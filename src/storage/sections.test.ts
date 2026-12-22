import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { z } from "zod";
import { createDoc } from "../implants/pixel-forge/core/doc";
import { DRAFT_KEY, serializeDraft } from "../implants/pixel-forge/core/draft";
import { writeShown } from "../integrations/payfit/shown";
import {
  writeCardFields,
  writeDialogFields,
  writeSelectedBoard,
} from "../integrations/youtrack/cardFields";
import {
  APP_PREFIXES,
  matches,
  pruneStorage,
  SECTIONS,
  type Section,
  type SectionStorage,
  VERSIONS_KEY,
} from "./sections";

function memory(
  entries: Record<string, string>,
): SectionStorage & { dump(): Record<string, string> } {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    dump: () => Object.fromEntries(map),
  };
}

const SEALED = "q83vEjRWeJCrze8SNFZ4kKvN7xI0VniQq83vEjRWeJA=";
const DRAFT = { doc: createDoc(16, 16), format: "16", layer: "accessory", name: "duck" } as const;
const youtrack = SECTIONS.find((s) => s.prefix === "#core-nexus/youtrack/")!;

/** The keys a new build erases on purpose; any other needs a section. */
const ERASED = [
  // Signs out.
  "#core-nexus/data-key",
  "#core-nexus/user-email",
  "#core-nexus/user-kid",
  // Written again by the cleanup itself.
  "#core-nexus/build-id",
  VERSIONS_KEY,
  // sessionStorage (src/boot.ts).
  "#core-nexus/reloaded-build",
];

/** The storage keys written in the source: up to the first `${` for a template. */
function sourceKeys(): Set<string> {
  const src = new URL("..", import.meta.url);
  const start = new RegExp(`["'\`]((?:${APP_PREFIXES.join("|")})[^"'\`$]*)`, "g");
  return new Set(
    readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f) && !/\.(test|stories)\.tsx?$/.test(f))
      .filter((f) => !f.startsWith("storage/"))
      .flatMap((f) => [...readFileSync(new URL(f, src), "utf8").matchAll(start)])
      .map((m) => m[1] ?? ""),
  );
}

/** What the app records once its storage is in the current format. */
const CURRENT = JSON.stringify(Object.fromEntries(SECTIONS.map((x) => [x.prefix, x.version])));

describe("sections", () => {
  it("covers every storage key of the source, or erases it on purpose", () => {
    const keys = sourceKeys();
    assert.ok(keys.has(DRAFT_KEY) && keys.has("#core-nexus/data-key"));
    const covered = (key: string) =>
      SECTIONS.some(({ prefix }) =>
        // "#core-nexus/youtrack" too: the constant a template completes.
        prefix.endsWith("/") ? `${key}/`.startsWith(prefix) : key === prefix,
      );
    assert.deepEqual(
      [...keys].filter((k) => !covered(k) && !ERASED.includes(k)),
      [],
      "add a section to sections.ts, or the key to ERASED",
    );
    assert.deepEqual(ERASED.filter(covered), []);
  });

  it("keeps what the app's own writers store", () => {
    const s = memory({});
    writeShown(["Ada"], s);
    writeCardFields("102-39", ["Type"], s);
    writeDialogFields("102-39", [], s);
    writeSelectedBoard("102-39", s);
    s.setItem(DRAFT_KEY, serializeDraft(DRAFT));
    s.setItem(VERSIONS_KEY, CURRENT);
    const { [VERSIONS_KEY]: __, ...before } = s.dump();
    assert.deepEqual(pruneStorage(s), { migrated: [], erased: [] });
    const { [VERSIONS_KEY]: _, ...after } = s.dump();
    assert.deepEqual(after, before);
  });

  it("erases a draft that is not one", () => {
    for (const bad of ["{", "null", '"duck"', "{}"]) {
      const s = memory({ [DRAFT_KEY]: bad });
      assert.deepEqual(pruneStorage(s).erased, [DRAFT_KEY]);
      assert.deepEqual(Object.keys(s.dump()), [VERSIONS_KEY]);
    }
  });

  it("leaves the keys of the origin's other sites", () => {
    const s = memory({ "other-app": "x", "core-nexus-demo": "y", "#core-nexus/old": "z" });
    pruneStorage(s);
    assert.deepEqual(
      Object.keys(s.dump()).sort(),
      ["core-nexus-demo", "other-app", VERSIONS_KEY].sort(),
    );
  });

  it("keeps valid sections, erases the session", () => {
    const s = memory({
      "#core-nexus/phosphor": "amber",
      "#core-nexus/data-key": "secret",
      "#core-nexus/user-email": "a@b.c",
      "#core-nexus/user-kid": "Zm9vYmFyYmF6cXV4MTIzNA",
      "#core-nexus/youtrack/Zm9vYmFyYmF6cXV4MTIzNA/key": SEALED,
      "#core-nexus/youtrack/Zm9vYmFyYmF6cXV4MTIzNA/connection": SEALED,
      "#core-nexus/youtrack/board": "102-39",
      "#core-nexus/youtrack/card-fields/102-39": '["Type","Assignee"]',
      "#core-nexus/payfit/Zm9vYmFyYmF6cXV4MTIzNA/key": SEALED,
      "#core-nexus/payfit/Zm9vYmFyYmF6cXV4MTIzNA/connection": SEALED,
      "#core-nexus/cycles/shown": '["Ada"]',
      [VERSIONS_KEY]: CURRENT,
    });
    assert.deepEqual(pruneStorage(s), { migrated: [], erased: [] });
    const { [VERSIONS_KEY]: versions, ...kept } = s.dump();
    assert.equal(JSON.parse(versions ?? "{}")["#core-nexus/payfit/"], 2);
    assert.deepEqual(Object.keys(kept).sort(), [
      "#core-nexus/cycles/shown",
      "#core-nexus/payfit/Zm9vYmFyYmF6cXV4MTIzNA/connection",
      "#core-nexus/payfit/Zm9vYmFyYmF6cXV4MTIzNA/key",
      "#core-nexus/phosphor",
      "#core-nexus/youtrack/Zm9vYmFyYmF6cXV4MTIzNA/connection",
      "#core-nexus/youtrack/Zm9vYmFyYmF6cXV4MTIzNA/key",
      "#core-nexus/youtrack/board",
      "#core-nexus/youtrack/card-fields/102-39",
    ]);
  });

  it("erases a whole section when one value no longer matches", () => {
    const s = memory({
      "#core-nexus/youtrack/Zm9vYmFyYmF6cXV4MTIzNA/key": SEALED,
      "#core-nexus/youtrack/card-fields/102-39": '{"fields":["Type"]}',
      "#core-nexus/payfit/Zm9vYmFyYmF6cXV4MTIzNA/key": SEALED,
      [VERSIONS_KEY]: CURRENT,
    });
    assert.deepEqual(pruneStorage(s).erased, ["#core-nexus/youtrack/"]);
    assert.deepEqual(Object.keys(s.dump()).sort(), [
      "#core-nexus/payfit/Zm9vYmFyYmF6cXV4MTIzNA/key",
      VERSIONS_KEY,
    ]);
  });

  it("erases a section holding an unknown key", () => {
    const s = memory({ "#core-nexus/payfit/Zm9vYmFyYmF6cXV4MTIzNA/token": SEALED });
    assert.deepEqual(pruneStorage(s).erased, ["#core-nexus/payfit/"]);
    assert.deepEqual(Object.keys(s.dump()), [VERSIONS_KEY]);
  });

  it("drops the connections stored by kid, keeps the preferences", () => {
    const s = memory({
      "#core-nexus/youtrack/f00dcafe/key": SEALED,
      "#core-nexus/youtrack/f00dcafe/connection": SEALED,
      "#core-nexus/youtrack/board": "102-39",
      "#core-nexus/payfit/f00dcafe/key": SEALED,
    });
    assert.deepEqual(pruneStorage(s), {
      migrated: ["#core-nexus/youtrack/", "#core-nexus/payfit/"],
      erased: [],
    });
    assert.deepEqual(Object.keys(s.dump()).sort(), [VERSIONS_KEY, "#core-nexus/youtrack/board"]);
  });

  // A section whose shown list became { people } in version 2.
  const names = z.string().transform((v) => JSON.parse(v) as unknown);
  const v2: Section = {
    prefix: "#core-nexus/cycles/",
    version: 2,
    rules: [[/^shown$/, names.pipe(z.object({ people: z.array(z.string()) }))]],
    migrations: {
      1: {
        rules: [[/^shown$/, names.pipe(z.array(z.string()))]],
        up: (e) => ({ shown: JSON.stringify({ people: JSON.parse(e.shown ?? "[]") }) }),
      },
    },
  };

  it("migrates an older version instead of erasing it", () => {
    const s = memory({ "#core-nexus/cycles/shown": '["Ada"]' });
    assert.deepEqual(pruneStorage(s, [v2]), { migrated: ["#core-nexus/cycles/"], erased: [] });
    assert.equal(s.dump()["#core-nexus/cycles/shown"], '{"people":["Ada"]}');
    assert.equal(s.dump()[VERSIONS_KEY], '{"#core-nexus/cycles/":2}');
    // Once recorded as version 2, it is kept as it is.
    assert.deepEqual(pruneStorage(s, [v2]), { migrated: [], erased: [] });
    assert.equal(s.dump()["#core-nexus/cycles/shown"], '{"people":["Ada"]}');
  });

  it("erases what no migration reads, and a newer version", () => {
    const old = memory({ "#core-nexus/cycles/shown": '"Ada"' });
    assert.deepEqual(pruneStorage(old, [v2]).erased, ["#core-nexus/cycles/"]);
    const newer = memory({
      "#core-nexus/cycles/shown": '["Ada"]',
      [VERSIONS_KEY]: '{"#core-nexus/cycles/":3}',
    });
    assert.deepEqual(pruneStorage(newer, [v2]).erased, ["#core-nexus/cycles/"]);
  });

  it("checks each kind of value", () => {
    const check = (k: string, v: string) =>
      matches({ [k.slice(youtrack.prefix.length)]: v }, youtrack.rules);
    assert.equal(check("#core-nexus/youtrack/Zm9vYmFyYmF6cXV4MTIzNA/key", "not base64!"), false);
    assert.equal(check("#core-nexus/youtrack/board", "../x"), false);
    assert.equal(check("#core-nexus/youtrack/dialog-fields/1", "nope"), false);
    assert.equal(check("#core-nexus/youtrack/dialog-fields/1", '["A"]'), true);
    assert.equal(matches({ "": "plaid" }, SECTIONS[0]?.rules ?? []), false);
    assert.equal(matches({ "": "amber" }, SECTIONS[0]?.rules ?? []), true);
  });
});
