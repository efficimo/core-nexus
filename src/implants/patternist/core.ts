import { errorMessage } from "../../utils/errorMessage";
import { fail, ok, type Result } from "../code-kit/result";

/** The flags offered, in the order of RegExp.prototype.flags; `g` is always on for listing. */
export const FLAGS = [
  { flag: "i", label: "i", title: "Ignore case" },
  { flag: "m", label: "m", title: "Multiline: ^ and $ match at line breaks" },
  { flag: "s", label: "s", title: "Dot all: . matches line breaks" },
  { flag: "u", label: "u", title: "Unicode: code points, \\p{…} classes" },
  { flag: "v", label: "v", title: "Unicode sets (replaces u): set operations in classes" },
  { flag: "y", label: "y", title: "Sticky: each match starts where the last ended" },
] as const;

/** At most this many matches are listed: a pattern matching everywhere stays usable. */
export const MATCH_LIMIT = 1000;

export type Match = {
  index: number;
  end: number;
  text: string;
  /** Numbered groups, 1-based in the pattern; undefined when the group did not take part. */
  groups: (string | undefined)[];
  named: Record<string, string | undefined>;
};

/** The end of a literal: only flags, each once. `/api/v1/users` is a path, not a literal. */
function isFlags(text: string): boolean {
  return /^[dgimsuvy]*$/.test(text) && new Set(text).size === text.length;
}

/**
 * Compiles a pattern typed without its slashes. A pasted literal
 * (`/ab+c/gi`) is read as such: its flags join the chosen ones.
 */
export function compile(pattern: string, flags: string): Result<RegExp> {
  let source = pattern;
  let all = flags;
  const literal = pattern.match(/^\/(.*)\/([a-z]*)$/s);
  if (literal && isFlags(literal[2]!)) {
    source = literal[1]!;
    all += literal[2];
  }
  if (!source) return fail("Type a pattern");
  const unique = [...new Set(all.replace(/g/g, ""))].join("");
  try {
    return ok(new RegExp(source, `g${unique}`));
  } catch (e) {
    return fail(errorMessage(e).replace(/^Invalid regular expression: /, ""));
  }
}

/** The matches of a global RegExp in `text`, up to `limit`; `truncated` when there were more. */
export function findMatches(
  re: RegExp,
  text: string,
  limit = MATCH_LIMIT,
): { matches: Match[]; truncated: boolean } {
  const matches: Match[] = [];
  for (const m of text.matchAll(re)) {
    if (matches.length === limit) return { matches, truncated: true };
    matches.push({
      index: m.index,
      end: m.index + m[0].length,
      text: m[0],
      groups: m.slice(1),
      named: { ...m.groups },
    });
  }
  return { matches, truncated: false };
}

/** A search to run: plain data, so it can be posted to the worker. */
export type Job = {
  source: string;
  flags: string;
  text: string;
  /** Also gives the text with every match replaced by this. */
  replacement?: string;
};

export type Found = { matches: Match[]; truncated: boolean; replaced?: string };

/** Runs a job. What the engine throws (a result too long, too much recursion) is its error. */
export function search({ source, flags, text, replacement }: Job): Result<Found> {
  try {
    const re = new RegExp(source, flags);
    const found = findMatches(re, text);
    return ok(
      replacement === undefined ? found : { ...found, replaced: replaceAll(re, text, replacement) },
    );
  } catch (e) {
    return fail(errorMessage(e));
  }
}

export type Segment = { text: string; match?: number };

/**
 * The text cut at the matches, for highlighting: plain segments and match
 * segments (with their number). Empty matches give no segment.
 */
export function segments(text: string, matches: readonly Match[]): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  matches.forEach((m, i) => {
    if (m.end === m.index) return;
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ text: m.text, match: i });
    at = m.end;
  });
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** String.prototype.replace with the pattern: $1, $<name>, $& and $$ work as in JS. */
export function replaceAll(re: RegExp, text: string, replacement: string): string {
  return text.replace(re, replacement);
}
