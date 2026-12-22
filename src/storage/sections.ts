import { z } from "zod";
import { PHOSPHORS } from "../ds/styles/phosphors";

/**
 * What localStorage keeps from one build to the next: sections, one prefix
 * each, every entry of a section checked against the schema of its key.
 * A build that changes what a section holds raises its `version` and adds
 * a migration from the previous one: the old entries, checked against the
 * old rules, are converted, and nothing is lost. A section that matches no
 * format it knows (or a newer one, after a rollback) is erased whole, and
 * the user reconnects or chooses again.
 * What belongs to no section (the data key, the signed-in user) is erased:
 * a new build signs out. Keys that are not the app's are never touched: the
 * origin (efficimo.github.io) is shared with other sites.
 */

export type SectionStorage = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

/** One kind of entry: the key, after the section's prefix, and its value. */
type Rule = readonly [key: RegExp, value: z.ZodType<unknown, string>];

/** A section's entries, by key after its prefix. */
export type Entries = Record<string, string>;

/** From version n to n + 1: the rules of version n, and the conversion. */
export type Migration = { rules: readonly Rule[]; up: (entries: Entries) => Entries };

export type Section = {
  /** The whole key, or the start of every key of the section (ending with "/"). */
  prefix: string;
  /** The version of `rules`; 1 until a build changes the format. */
  version: number;
  rules: readonly Rule[];
  /** By the version they start from: migrations[1] turns version 1 into 2. */
  migrations?: Readonly<Record<number, Migration>>;
};

/** The version of each section, as last written: { prefix: version }. */
export const VERSIONS_KEY = "#core-nexus/storage-versions";

/** The start of every key the app writes, in localStorage and sessionStorage. */
export const APP_PREFIXES = ["#core-nexus/", "core-nexus:"] as const;

/** A value encrypted by @efficimo/cipher (AES-GCM, RSA-OAEP): base64. */
const sealed = z
  .string()
  .min(24)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/);

/** A JSON value, checked by `schema` once parsed. */
const json = <T>(schema: z.ZodType<T>) =>
  z
    .string()
    .transform((s, ctx) => {
      try {
        return JSON.parse(s) as unknown;
      } catch {
        ctx.issues.push({ code: "custom", message: "not JSON", input: s });
        return z.NEVER;
      }
    })
    .pipe(schema);

const names = json(z.array(z.string()));
/** The sealed entries of a user, by their id (integrations/session.ts, userIdOf). */
const ownEntry = /^[\w-]{22}\/(key|connection)$/;

/**
 * Version 1 stored them by `kid`, the master key's id: nothing reads those any
 * more. They go, the user reconnects; the preferences stay.
 */
const kidEntry = /^[^/]+\/(key|connection)$/;
const dropKidEntries = (entries: Entries): Entries =>
  Object.fromEntries(Object.entries(entries).filter(([key]) => !kidEntry.test(key)));

const youtrackPreferences: readonly Rule[] = [
  [/^board$/, z.string().regex(/^[\w-]+$/)],
  [/^(card|dialog)-fields\/[\w-]+$/, names],
];

export const SECTIONS: readonly Section[] = [
  {
    prefix: "#core-nexus/phosphor",
    version: 1,
    rules: [[/^$/, z.string().refine((v) => Object.hasOwn(PHOSPHORS, v))]],
  },
  {
    // integrations/youtrack: vault.ts (sealed), cardFields.ts (preferences).
    prefix: "#core-nexus/youtrack/",
    version: 2,
    rules: [[ownEntry, sealed], ...youtrackPreferences],
    migrations: { 1: { rules: [[kidEntry, sealed], ...youtrackPreferences], up: dropKidEntries } },
  },
  {
    // integrations/payfit: vault.ts (sealed).
    prefix: "#core-nexus/payfit/",
    version: 2,
    rules: [[ownEntry, sealed]],
    migrations: { 1: { rules: [[kidEntry, sealed]], up: dropKidEntries } },
  },
  {
    // integrations/payfit/shown.ts: the people the calendar shows.
    prefix: "#core-nexus/cycles/",
    version: 1,
    rules: [[/^shown$/, names]],
  },
  {
    // implants/pixel-forge/core/draft.ts: the drawing in progress. Only its
    // outline is checked: parseDraft reads the rest, and copes with it.
    prefix: "core-nexus:pixel-forge:draft",
    version: 1,
    rules: [[/^$/, json(z.looseObject({ v: z.number() }))]],
  },
];

const keysOf = (storage: SectionStorage): string[] =>
  Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
    (k): k is string => k !== null,
  );

/** Erases the app's entries, and only them. */
export function clearAppKeys(storage: SectionStorage): void {
  for (const key of keysOf(storage)) {
    if (APP_PREFIXES.some((p) => key.startsWith(p))) storage.removeItem(key);
  }
}

const owns = (section: Section, key: string): boolean =>
  section.prefix.endsWith("/") ? key.startsWith(section.prefix) : key === section.prefix;

function entriesOf(section: Section, storage: SectionStorage): Entries {
  const entries: Entries = {};
  for (const key of keysOf(storage)) {
    const value = storage.getItem(key);
    if (owns(section, key) && value !== null) entries[key.slice(section.prefix.length)] = value;
  }
  return entries;
}

/** Whether every entry has a known key and a valid value under `rules`. */
export function matches(entries: Entries, rules: readonly Rule[]): boolean {
  return Object.entries(entries).every(([key, value]) => {
    const rule = rules.find(([pattern]) => pattern.test(key));
    return rule?.[1].safeParse(value).success === true;
  });
}

/**
 * The entries in the section's current format: as they are, or migrated
 * from `from`; null when they match no format the section knows.
 */
export function upgrade(section: Section, entries: Entries, from: number): Entries | null {
  if (from > section.version) return null;
  let current = entries;
  for (let v = from; v < section.version; v++) {
    const migration = section.migrations?.[v];
    if (!migration || !matches(current, migration.rules)) return null;
    try {
      current = migration.up(current);
    } catch {
      return null;
    }
  }
  return matches(current, section.rules) ? current : null;
}

function readVersions(storage: SectionStorage): Record<string, number> {
  const parsed = json(z.record(z.string(), z.number().int())).safeParse(
    storage.getItem(VERSIONS_KEY) ?? "{}",
  );
  return parsed.success ? parsed.data : {};
}

export type PruneResult = { migrated: string[]; erased: string[] };

/**
 * Brings each section to its current version (kept, or migrated), erases
 * the ones that match no known format, and every key of the app outside a
 * section; then records the versions. Data stored before versions existed counts as
 * version 1.
 */
export function pruneStorage(
  storage: SectionStorage,
  sections: readonly Section[] = SECTIONS,
): PruneResult {
  const versions = readVersions(storage);
  const result: PruneResult = { migrated: [], erased: [] };
  const upgraded = new Map<Section, Entries>();
  for (const section of sections) {
    const entries = entriesOf(section, storage);
    if (Object.keys(entries).length === 0) continue;
    const from = versions[section.prefix] ?? 1;
    const next = upgrade(section, entries, from);
    if (next === null) result.erased.push(section.prefix);
    else {
      upgraded.set(section, next);
      if (from !== section.version) result.migrated.push(section.prefix);
    }
  }
  clearAppKeys(storage);
  for (const [section, entries] of upgraded) {
    for (const [key, value] of Object.entries(entries))
      storage.setItem(section.prefix + key, value);
  }
  storage.setItem(
    VERSIONS_KEY,
    JSON.stringify(Object.fromEntries(sections.map((s) => [s.prefix, s.version]))),
  );
  return result;
}
