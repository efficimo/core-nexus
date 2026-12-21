/**
 * The absences of an ICS feed (RFC 5545), as the payfit-ics-filter worker
 * serves them: one VEVENT per absence, its SUMMARY "Absence - <name>" (the
 * worker reads the person the same way). Only what the calendar needs is
 * read: who, from which day to which day, and whether a day is only half
 * taken. Pure: the tests feed it text.
 */

/** A calendar day, `YYYY-MM-DD`, in the viewer's time zone. */
export type Day = string;

/** Half of a day: the morning or the afternoon, when the absence does not take it all. */
export type Half = "am" | "pm";

export type Absence = {
  readonly uid: string;
  readonly person: string;
  /** First day, inclusive. */
  readonly start: Day;
  /** Last day, inclusive. */
  readonly end: Day;
  /** Set when only half of the first day is taken: the half it takes (the afternoon, when longer than a day). */
  readonly startHalf?: Half;
  /** Set when only half of the last day is taken (the morning, when longer than a day). For one day, as startHalf. */
  readonly endHalf?: Half;
};

/**
 * PayFit says a half day in the DESCRIPTION, never by the times (its events
 * are all whole days): "21 déc. 2026 (matin)", or for a span "from: 21 déc.
 * 2026 (après-midi)\nto: 23 déc. 2026 (matin)". The halves of the first and
 * last days, as written; none when the text says none.
 */
const HALF_WORD = { matin: "am", "après-midi": "pm" } as const;
function halvesOf(description: string): { from?: Half; to?: Half } {
  const half = (line: string | undefined): Half | undefined => {
    const word = line?.match(/\((matin|après-midi)\)/)?.[1] as keyof typeof HALF_WORD | undefined;
    return word ? HALF_WORD[word] : undefined;
  };
  const lines = description.split("\n");
  const from = lines.find((l) => /^\s*from:/i.test(l));
  if (from) return { from: half(from), to: half(lines.find((l) => /^\s*to:/i.test(l))) };
  const one = half(lines[0]);
  return { from: one, to: one };
}

const SUMMARY_PREFIX = /^Absence\s*-\s*/i;

/** The lines of the feed, folded lines joined back (RFC 5545 §3.1). */
export function unfold(text: string): string[] {
  const out: string[] = [];
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else if (line !== "") {
      out.push(line);
    }
  }
  return out;
}

type Property = { readonly params: Readonly<Record<string, string>>; readonly value: string };

function property(line: string): [string, Property] {
  const colon = line.indexOf(":");
  const head = colon < 0 ? line : line.slice(0, colon);
  const value = colon < 0 ? "" : line.slice(colon + 1);
  const [name = "", ...rest] = head.split(";");
  const params: Record<string, string> = {};
  for (const p of rest) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return [name.toUpperCase(), { params, value }];
}

function unescapeText(s: string): string {
  // One pass: an escaped backslash before an n stays a backslash and an n.
  return s.replace(/\\([,;\\nN])/g, (_, c: string) => (c === "n" || c === "N" ? "\n" : c));
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The day of a local date. */
export function dayOf(d: Date): Day {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The local date of a day, at midnight. */
export function dateOf(day: Day): Date {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** `n` days after `day` (before, when negative). */
export function addDays(day: Day, n: number): Day {
  const d = dateOf(day);
  d.setDate(d.getDate() + n);
  return dayOf(d);
}

/**
 * A DTSTART or DTEND: a day (`VALUE=DATE`, `20261221`), or a moment
 * (`20261221T083000Z` in UTC, a floating or TZID time read as local). A TZID
 * other than the viewer's is read as local time too: an absence is counted
 * in days, a few hours of offset do not change them.
 */
function readTime(p: Property): { date: Date; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(p.value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h === undefined || p.params.VALUE === "DATE") {
    return { date: new Date(Number(y), Number(mo) - 1, Number(d)), allDay: true };
  }
  const parts = [
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s ?? 0),
  ] as const;
  return { date: z ? new Date(Date.UTC(...parts)) : new Date(...parts), allDay: false };
}

const DAY_MS = 24 * 60 * 60 * 1000;

function toAbsence(props: Map<string, Property>, index: number): Absence | null {
  const summary = props.get("SUMMARY");
  const person = summary
    ? unescapeText(summary.value).replace(/\s+/g, " ").replace(SUMMARY_PREFIX, "").trim()
    : "";
  const startProp = props.get("DTSTART");
  const start = startProp ? readTime(startProp) : null;
  if (!person || !start) return null;
  const endProp = props.get("DTEND");
  const end = endProp ? readTime(endProp) : null;
  const uid = props.get("UID")?.value ?? `absence-${index}`;
  const first = dayOf(start.date);

  if (start.allDay) {
    // DTEND of a day is exclusive; none: the one day.
    const last = end ? addDays(dayOf(end.date), -1) : first;
    const until = last < first ? first : last;
    const { from, to } = halvesOf(unescapeText(props.get("DESCRIPTION")?.value ?? ""));
    if (until === first) {
      // One day: the half said, by either end ("from: … (matin) to: … (matin)").
      const one = from === to ? from : from === "pm" ? "pm" : to === "am" ? "am" : undefined;
      return one
        ? { uid, person, start: first, end: until, startHalf: one, endHalf: one }
        : { uid, person, start: first, end: until };
    }
    // A span: starting in the afternoon takes half the first day, ending in the morning half the last.
    return {
      uid,
      person,
      start: first,
      end: until,
      ...(from === "pm" ? { startHalf: "pm" as const } : {}),
      ...(to === "am" ? { endHalf: "am" as const } : {}),
    };
  }
  // A moment: the days it touches. Shorter than a day: a half day, by its start.
  const until = end?.date ?? start.date;
  const length = until.getTime() - start.date.getTime();
  if (length > 0 && length < DAY_MS / 2 + 60 * 60 * 1000 && dayOf(until) === first) {
    return {
      uid,
      person,
      start: first,
      end: first,
      ...(start.date.getHours() < 12
        ? { startHalf: "am" as const, endHalf: "am" as const }
        : { startHalf: "pm" as const, endHalf: "pm" as const }),
    };
  }
  // The end instant itself is not taken: an absence ending at midnight stops the day before.
  const last = dayOf(new Date(until.getTime() - 1));
  return { uid, person, start: first, end: last < first ? first : last };
}

/** Every absence of the feed, in its order; events it cannot read are skipped. */
export function parseAbsences(text: string): Absence[] {
  const out: Absence[] = [];
  let props: Map<string, Property> | null = null;
  let depth = 0;
  let index = 0;
  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") {
      props = new Map();
      depth = 0;
      continue;
    }
    if (!props) continue;
    if (line === "END:VEVENT") {
      const a = toAbsence(props, index++);
      if (a) out.push(a);
      props = null;
      continue;
    }
    // A component inside the event (VALARM): its properties are not the event's.
    if (line.startsWith("BEGIN:")) depth++;
    else if (line.startsWith("END:")) depth--;
    else if (depth === 0) {
      const [name, p] = property(line);
      if (!props.has(name)) props.set(name, p);
    }
  }
  return out;
}
