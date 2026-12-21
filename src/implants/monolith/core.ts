import { fail, messageOf, ok, type Result } from "../code-kit/result";

export const INDENTS = ["2", "4", "tab", "min"] as const;
export type Indent = (typeof INDENTS)[number];

export type JsonError = {
  message: string;
  /** 1-based, when the engine's message gives the place. */
  line?: number;
  column?: number;
};

export type Parsed = { ok: true; value: unknown } | { ok: false; error: JsonError };

/**
 * The place of a parse error, read from the engine's message: V8 and
 * Firefox give "line L column C", older V8 only "position P" (an offset,
 * turned into a line and a column of `text`). Safari gives neither.
 */
export function errorPlace(message: string, text: string): { line?: number; column?: number } {
  const lc = message.match(/line (\d+) column (\d+)/);
  if (lc) return { line: Number(lc[1]), column: Number(lc[2]) };
  const pos = message.match(/position (\d+)/);
  if (!pos) return {};
  const before = text.slice(0, Number(pos[1])).split("\n");
  return { line: before.length, column: (before.at(-1)?.length ?? 0) + 1 };
}

/** JSON.parse, with the error's line and column when they can be known. */
export function parseJson(text: string): Parsed {
  if (!text.trim()) return { ok: false, error: { message: "Nothing to parse" } };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    const raw = messageOf(e);
    const place = errorPlace(raw, text);
    // With the place given apart, the engine's own copy of it goes.
    const message = place.line
      ? raw
          .replace(/\s*\(line \d+ column \d+\)/, "")
          .replace(/ at line \d+ column \d+ of the JSON data/, "")
          .replace(/ (in JSON )?at position \d+/, "")
      : raw;
    return { ok: false, error: { message, ...place } };
  }
}

/** A copy of `value` whose object keys are sorted, at every depth (arrays keep their order). */
export function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

/** Pretty-prints (or minifies, `min`) a JSON text. */
export function formatJson(
  text: string,
  indent: Indent,
  options: { sort?: boolean } = {},
): Result<string> {
  const parsed = parseJson(text);
  if (!parsed.ok) return fail(describeError(parsed.error));
  return ok(renderJson(parsed.value, indent, options.sort));
}

/** A parsed value written back with the indentation, its keys sorted or not. */
export function renderJson(value: unknown, indent: Indent, sort = false): string {
  const space = indent === "min" ? undefined : indent === "tab" ? "\t" : Number(indent);
  return JSON.stringify(sort ? sortKeys(value) : value, null, space);
}

/** The error as one line: "Line 3, column 7: …". */
export function describeError(error: JsonError): string {
  return error.line
    ? `Line ${error.line}, column ${error.column}: ${error.message}`
    : error.message;
}

export type JsonStats = { kind: string; keys: number; depth: number; bytes: number };

/** What the document holds: its root kind, how many keys in all, how deep it nests, its UTF-8 size. */
export function jsonStats(value: unknown, text: string): JsonStats {
  let keys = 0;
  const depth = (v: unknown): number => {
    if (Array.isArray(v)) return 1 + Math.max(0, ...v.map(depth));
    if (v && typeof v === "object") {
      const vals = Object.values(v);
      keys += vals.length;
      return 1 + Math.max(0, ...vals.map(depth));
    }
    return 0;
  };
  const kind = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
  const d = depth(value);
  return { kind, keys, depth: d, bytes: new TextEncoder().encode(text).length };
}
