import { fail, ok, type Result } from "../code-kit/result";

export type Unit = "s" | "ms" | "µs" | "ns";

export type Instant = {
  /** Milliseconds since the epoch (sub-millisecond digits are dropped). */
  ms: number;
  /** How the input was read: a number in some unit, or a date text. */
  read: Unit | "date" | "now";
};

export const UNIT_LABEL: Record<Instant["read"], string> = {
  s: "Unix seconds",
  ms: "Unix milliseconds",
  µs: "Unix microseconds",
  ns: "Unix nanoseconds",
  date: "Date text",
  now: "Now",
};

/**
 * The unit of an epoch number, guessed from its size, as the online
 * converters do: up to 11 digits seconds (until year 5138), 14 ms, 17 µs,
 * beyond ns. A negative number (before 1970) is read the same way.
 */
export function guessUnit(n: number): Unit {
  const a = Math.abs(n);
  if (a < 1e11) return "s";
  if (a < 1e14) return "ms";
  if (a < 1e17) return "µs";
  return "ns";
}

/** Places the decimal point moves right to read a number of the unit in milliseconds. */
const SHIFT: Record<Unit, number> = { s: 3, ms: 0, µs: -3, ns: -6 };

/**
 * The digits of an epoch number in whole milliseconds, the rest dropped.
 * Moved as text: 1709283600.123 × 1000 gives …122.99 in floating point.
 */
function toMs(sign: string, whole: string, fraction: string, unit: Unit): number {
  const shift = SHIFT[unit];
  const digits =
    shift < 0 ? whole.slice(0, shift) : whole + fraction.slice(0, shift).padEnd(shift, "0");
  const ms = Number(digits);
  return sign && ms !== 0 ? -ms : ms;
}

/**
 * Reads an epoch number (unit guessed or forced), "now", or a date text
 * (ISO 8601, RFC 2822, anything Date.parse takes; a date-only ISO is UTC
 * midnight, as Date.parse reads it).
 */
export function parseInstant(input: string, now: number, unit?: Unit): Result<Instant> {
  const text = input.trim();
  if (!text) return fail("Type a timestamp or a date");
  if (/^now$/i.test(text)) return ok({ ms: now, read: "now" });
  const number = text.match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (number) {
    const [, sign = "", whole = "", fraction = ""] = number;
    const u = unit ?? guessUnit(Number(text));
    const ms = toMs(sign, whole, fraction, u);
    if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) return fail("Out of the range of dates");
    return ok({ ms, read: u });
  }
  const ms = Date.parse(text);
  if (Number.isNaN(ms)) return fail(`Not a date: "${text}"`);
  return ok({ ms, read: "date" });
}

export type Row = { label: string; value: string };

/** "in 3 days", "5 minutes ago": the largest unit that fits, in English. */
export function relative(ms: number, now: number): string {
  const diff = ms - now;
  const fmt = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000_000],
    ["month", 2_592_000_000],
    ["week", 604_800_000],
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
    ["second", 1000],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(diff) >= size) return fmt.format(Math.round(diff / size), unit);
  }
  return fmt.format(0, "second");
}

/** The offset of `timeZone` at that instant, as "+01:00". */
export function offset(ms: number, timeZone: string): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(ms)
    .find((p) => p.type === "timeZoneName")?.value;
  const o = part?.replace("GMT", "") ?? "";
  return o === "" ? "+00:00" : o;
}

/** A year of ISO 8601: four digits, or a sign and six outside 0 to 9999 (year 0 is 1 BC). */
function isoYear(year: number): string {
  if (year >= 0 && year <= 9999) return String(year).padStart(4, "0");
  return `${year < 0 ? "-" : "+"}${String(Math.abs(year)).padStart(6, "0")}`;
}

/** The instant in the zone, as an ISO 8601 text with its offset: 2024-03-01T10:00:00.000+01:00. */
export function isoInZone(ms: number, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hourCycle: "h23",
      era: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(ms)
      .map((p) => [p.type, p.value]),
  );
  // The calendar counts 1 BC, 1 AD; ISO 8601 counts 0, 1.
  const year = parts.era?.startsWith("B") ? 1 - Number(parts.year) : Number(parts.year);
  const millis = String(((ms % 1000) + 1000) % 1000).padStart(3, "0");
  return `${isoYear(year)}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}.${millis}${offset(ms, timeZone)}`;
}

/** The date in full in the zone; the era is told where the year alone would mislead (before 100). */
function localDate(ms: number, timeZone: string): string {
  const early = ms < Date.UTC(100, 0, 1);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    ...(early
      ? {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          era: "short",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZoneName: "short",
        }
      : { dateStyle: "full", timeStyle: "long" }),
  }).format(ms);
}

/** Every reading of the instant, for the result table. */
export function describeInstant(ms: number, now: number, timeZone: string): Row[] {
  const date = new Date(ms);
  return [
    { label: "Unix seconds", value: String(Math.floor(ms / 1000)) },
    { label: "Unix milliseconds", value: String(ms) },
    { label: "ISO 8601 UTC", value: date.toISOString() },
    { label: `ISO 8601 (${timeZone})`, value: isoInZone(ms, timeZone) },
    {
      label: `Local (${timeZone})`,
      value: localDate(ms, timeZone),
    },
    { label: "RFC 7231 (HTTP)", value: date.toUTCString() },
    { label: "Relative", value: relative(ms, now) },
  ];
}
