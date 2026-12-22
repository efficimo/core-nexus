import { type Absence, addDays, type Day, dateOf, dayOf, type Half } from "./ics";

/**
 * The calendar's layout, without React: the months to show, the weeks of a
 * month (Monday first), and who is away on each day. Pure: the tests and
 * the stories call it with fixed dates.
 */

/** A month, `YYYY-MM`. */
export type Month = string;

export function monthOf(day: Day): Month {
  return day.slice(0, 7);
}

/** `n` months after `month` (before, when negative). */
export function addMonths(month: Month, n: number): Month {
  const [y = 0, m = 1] = month.split("-").map(Number);
  return dayOf(new Date(y, m - 1 + n, 1)).slice(0, 7);
}

/** How many months from `from` to `to`: 1 from 2026-12 to 2027-01. */
export function monthsBetween(from: Month, to: Month): number {
  const [fy = 0, fm = 1] = from.split("-").map(Number);
  const [ty = 0, tm = 1] = to.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

/**
 * The absences are fetched by blocks of three months (a quarter): the months
 * in view fall in one or two blocks, each fetched once and kept. A block is
 * named by its first month.
 */
export function blockOf(month: Month): Month {
  const [y = 0, m = 1] = month.split("-").map(Number);
  return `${y}-${String(m - ((m - 1) % 3)).padStart(2, "0")}`;
}

/** The blocks that cover the months from `first` to `last`. */
export function blocksBetween(first: Month, last: Month): Month[] {
  const out: Month[] = [];
  for (let b = blockOf(first); b <= blockOf(last); b = addMonths(b, 3)) out.push(b);
  return out;
}

/** The days of a block, as the worker's from and to (both included). */
export function blockDays(block: Month): { from: Day; to: Day } {
  return { from: `${block}-01`, to: addDays(`${addMonths(block, 3)}-01`, -1) };
}

/** The months from `before` months before `month` to `after` months after it. */
export function monthRange(month: Month, before: number, after: number): Month[] {
  return Array.from({ length: before + after + 1 }, (_, i) => addMonths(month, i - before));
}

/**
 * The weeks of a month, Monday to Sunday: each week seven cells, a day of
 * the month or null (the days of the next or previous month stay empty).
 */
export function monthWeeks(month: Month): (Day | null)[][] {
  const first = dateOf(`${month}-01`);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Day | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** Saturday or Sunday. */
export function isWeekend(day: Day): boolean {
  const d = dateOf(day).getDay();
  return d === 0 || d === 6;
}

/** One person away on one day; `half` when only the morning or the afternoon. */
export type Away = { readonly person: string; readonly half?: Half };

/**
 * Who is away on each day, among `shown` (every person when null), by name.
 * Two absences of one person on one day merge: a half day and another half
 * make a day.
 */
export function awayByDay(
  absences: readonly Absence[],
  shown: ReadonlySet<string> | null,
): Map<Day, Away[]> {
  const byDay = new Map<Day, Map<string, Half | "day">>();
  for (const a of absences) {
    if (shown && !shown.has(a.person)) continue;
    for (let d = a.start; d <= a.end; d = addDays(d, 1)) {
      const people = byDay.get(d) ?? new Map<string, Half | "day">();
      const had = people.get(a.person);
      const now: Half | "day" =
        (d === a.start ? a.startHalf : undefined) ?? (d === a.end ? a.endHalf : undefined) ?? "day";
      people.set(a.person, had === undefined || had === now ? now : "day");
      byDay.set(d, people);
    }
  }
  const out = new Map<Day, Away[]>();
  for (const [d, people] of byDay) {
    out.set(
      d,
      [...people]
        .sort(([a], [b]) => a.localeCompare(b, "fr"))
        .map(([person, span]) => (span === "day" ? { person } : { person, half: span })),
    );
  }
  return out;
}

/** The initials of a name: "Nicolas Couet" gives "NC", for the narrow cells. */
export function initials(name: string): string {
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 3);
}
