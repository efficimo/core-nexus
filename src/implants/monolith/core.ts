import { errorMessage } from "../../utils/errorMessage";
import { type Indent, type JsonDoc, readJson, renderJson } from "../code-kit/json";
import { fail, type Result } from "../code-kit/result";

export type JsonError = {
  message: string;
  /** 1-based, when the engine's message gives the place. */
  line?: number;
  column?: number;
};

export type Parsed = { ok: true; doc: JsonDoc } | { ok: false; error: JsonError };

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

/** Checks a text with JSON.parse and reads its tree, or gives the error's line and column. */
export function parseJson(text: string): Parsed {
  if (!text.trim()) return { ok: false, error: { message: "Nothing to parse" } };
  try {
    JSON.parse(text);
    return { ok: true, doc: readJson(text) };
  } catch (e) {
    const raw = errorMessage(e);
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

/** Pretty-prints (or minifies, `min`) a JSON text. */
export function formatJson(
  text: string,
  indent: Indent,
  options: { sort?: boolean } = {},
): Result<string> {
  const parsed = parseJson(text);
  if (!parsed.ok) return fail(describeError(parsed.error));
  return renderJson(parsed.doc.root, indent, options.sort);
}

/** The error as one line: "Line 3, column 7: …". */
export function describeError(error: JsonError): string {
  return error.line
    ? `Line ${error.line}, column ${error.column}: ${error.message}`
    : error.message;
}

export type JsonStats = { kind: string; keys: number; depth: number; bytes: number };

/** What the document holds: its root kind, how many keys in all, how deep it nests, its UTF-8 size. */
export function jsonStats({ root, keys, depth }: JsonDoc, text: string): JsonStats {
  return { kind: root.kind, keys, depth, bytes: new TextEncoder().encode(text).length };
}
