import { awayByDay, isWeekend } from "./calendar";
import { type Absence, addDays, type Day, type Half } from "./ics";

/** One person away, from a day to another (both included). */
export type AwaySpan = {
  readonly person: string;
  readonly start: Day;
  readonly end: Day;
  /** Only the morning or the afternoon: of the day asked about, or of a span of one day. */
  readonly half?: Half;
};

/** The first day after `day` that is not on a weekend. */
function nextWorkingDay(day: Day): Day {
  let d = addDays(day, 1);
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}

/**
 * Who is away today, and who will be in the `days` days that follow, among
 * `shown` (everyone when null). Absences that follow each other, weekends
 * aside, are one span: "until" is the day before the person is back.
 */
export function awayAround(
  absences: readonly Absence[],
  shown: ReadonlySet<string> | null,
  today: Day,
  days = 7,
): { now: AwaySpan[]; next: AwaySpan[] } {
  const spans = new Map<string, { start: Day; end: Day; halves: Map<Day, Half> }[]>();
  const byDay = [...awayByDay(absences, shown)].sort(([a], [b]) => a.localeCompare(b));
  for (const [day, people] of byDay) {
    for (const { person, half } of people) {
      const own = spans.get(person) ?? [];
      spans.set(person, own);
      let span = own.at(-1);
      if (span && day <= nextWorkingDay(span.end)) span.end = day;
      else {
        span = { start: day, end: day, halves: new Map() };
        own.push(span);
      }
      if (half) span.halves.set(day, half);
    }
  }
  const last = addDays(today, days);
  const all = [...spans].flatMap(([person, own]) => own.map((s) => ({ person, ...s })));
  const by = (a: { start: Day; person: string }, b: { start: Day; person: string }) =>
    a.start.localeCompare(b.start) || a.person.localeCompare(b.person, "fr");
  const now = all
    .filter((s) => s.start <= today && today <= s.end)
    .map(({ person, start, end, halves }) => ({ person, start, end, half: halves.get(today) }))
    .sort((a, b) => a.person.localeCompare(b.person, "fr"));
  const next = all
    .filter((s) => s.start > today && s.start <= last)
    .map(({ person, start, end, halves }) => ({
      person,
      start,
      end,
      half: start === end ? halves.get(start) : undefined,
    }))
    .sort(by);
  return { now, next };
}
