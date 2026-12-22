import { fail, ok, type Result } from "../code-kit/result";

/**
 * Line diff by Myers' O((N+M)·D) algorithm, the one git and diff use: the
 * shortest edit script, deletions before insertions in each change.
 */

export type Op = (
  | { type: "equal"; text: string; a: number; b: number }
  | { type: "del"; text: string; a: number }
  | { type: "add"; text: string; b: number }
) & {
  /** Last line of its text, which does not end it with a newline (set by patchOps). */
  noEol?: true;
};

export type DiffOptions = {
  ignoreCase?: boolean;
  /** Ignores leading and trailing whitespace, and collapses inner runs. */
  ignoreWhitespace?: boolean;
};

/** Beyond this many differing lines the trace would be too large: the texts are too far apart. */
export const MAX_EDITS = 5000;

export function splitLines(text: string): string[] {
  if (text === "") return [];
  const lines = text.split(/\r\n|\r|\n/);
  // A final newline ends the last line rather than starting an empty one.
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

/** Whether the last line of the text lacks its newline: a patch has to say so. */
export function endsWithoutNewline(text: string): boolean {
  return text !== "" && !/[\r\n]$/.test(text);
}

function normalizer(o: DiffOptions): (s: string) => string {
  return (s) => {
    let t = o.ignoreWhitespace ? s.trim().replace(/\s+/g, " ") : s;
    if (o.ignoreCase) t = t.toLowerCase();
    return t;
  };
}

/**
 * The edit script turning `a` into `b`; line numbers are 1-based. An equal
 * line gives the text of `a`: the two may differ by what the options ignore,
 * and the context of a patch is matched against the original.
 */
export function diffLines(a: string[], b: string[], options: DiffOptions = {}): Result<Op[]> {
  const norm = normalizer(options);
  const na = a.map(norm);
  const nb = b.map(norm);
  const n = na.length;
  const m = nb.length;
  const max = n + m;
  // v[k + off]: the furthest x on diagonal k; trace[d] keeps v[-d-1 .. d+1] before step d.
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= max; d++) {
    if (d > MAX_EDITS) {
      return fail(`More than ${MAX_EDITS} lines differ: the texts are too far apart to compare`);
    }
    trace.push(v.slice(off - d - 1, off + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x =
        k === -d || (k !== d && v[off + k - 1]! < v[off + k + 1]!)
          ? v[off + k + 1]!
          : v[off + k - 1]! + 1;
      let y = x - k;
      while (x < n && y < m && na[x] === nb[y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
    if (found >= 0) break;
  }

  // Walk back from (n, m) through the saved states.
  const ops: Op[] = [];
  let x = n;
  let y = m;
  for (let d = found; d >= 0; d--) {
    const t = trace[d]!;
    const at = (k: number) => t[k + d + 1]!;
    const k = x - y;
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = d === 0 ? 0 : at(prevK);
    const prevY = d === 0 ? 0 : prevX - prevK;
    while (x > prevX && y > prevY) {
      x--;
      y--;
      ops.push({ type: "equal", text: a[x]!, a: x + 1, b: y + 1 });
    }
    if (d > 0) {
      if (x === prevX) ops.push({ type: "add", text: b[prevY]!, b: prevY + 1 });
      else ops.push({ type: "del", text: a[prevX]!, a: prevX + 1 });
    }
    x = prevX;
    y = prevY;
  }
  return ok(delsFirst(ops.reverse()));
}

/**
 * In each run of changes, the deletions before the insertions, as diff and
 * git print them. Still a valid script: each side keeps its own order.
 */
function delsFirst(ops: Op[]): Op[] {
  const out: Op[] = [];
  let dels: Op[] = [];
  let adds: Op[] = [];
  const flush = () => {
    out.push(...dels, ...adds);
    dels = [];
    adds = [];
  };
  for (const o of ops) {
    if (o.type === "del") dels.push(o);
    else if (o.type === "add") adds.push(o);
    else {
      flush();
      out.push(o);
    }
  }
  flush();
  return out;
}

const NO_EOL = "\n\\ No newline at end of file";

export type DiffStats = { added: number; removed: number; unchanged: number };

export function diffStats(ops: readonly Op[]): DiffStats {
  const s = { added: 0, removed: 0, unchanged: 0 };
  for (const o of ops) {
    if (o.type === "add") s.added++;
    else if (o.type === "del") s.removed++;
    else s.unchanged++;
  }
  return s;
}

/**
 * The script for a patch, which also compares the newline at the end of the
 * texts: a last line without its newline is marked, and is not equal to a
 * line that has one. With `ignoreWhitespace` two last lines stay equal, as
 * the original has them.
 */
export function patchOps(
  ops: readonly Op[],
  a: string,
  b: string,
  options: DiffOptions = {},
): Op[] {
  const lastA = endsWithoutNewline(a) ? splitLines(a).length : 0;
  const lastB = endsWithoutNewline(b) ? splitLines(b).length : 0;
  if (!lastA && !lastB) return [...ops];
  const mark = (o: Op, cut: boolean): Op => (cut ? { ...o, noEol: true } : o);
  const endA = ops.findLast((o) => o.type !== "add");
  const endB = ops.findLast((o) => o.type !== "del");
  return delsFirst(
    ops.flatMap((o) => {
      if (o.type === "del") return [mark(o, o.a === lastA)];
      if (o.type === "add") return [mark(o, o.b === lastB)];
      const cutA = o.a === lastA;
      const cutB = o.b === lastB;
      const same = cutA === cutB || (options.ignoreWhitespace && o === endA && o === endB);
      if (same) return [mark(o, cutA)];
      return [
        mark({ type: "del", text: o.text, a: o.a }, cutA),
        mark({ type: "add", text: o.text, b: o.b }, cutB),
      ];
    }),
  );
}

export type Hunk = { header: string; ops: Op[] };

/** Groups the changes with `context` unchanged lines around them, as unified diff hunks. */
export function hunks(ops: readonly Op[], context = 3): Hunk[] {
  const changed = ops.map((o, i) => (o.type === "equal" ? -1 : i)).filter((i) => i >= 0);
  if (changed.length === 0) return [];
  const ranges: [number, number][] = [];
  for (const i of changed) {
    const start = Math.max(0, i - context);
    const end = Math.min(ops.length - 1, i + context);
    const last = ranges.at(-1);
    if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
    else ranges.push([start, end]);
  }
  // Lines of each side passed so far, counted once from hunk to hunk.
  let at = 0;
  let aLine = 0;
  let bLine = 0;
  const advance = (to: number) => {
    for (; at < to; at++) {
      const { type } = ops[at]!;
      if (type !== "add") aLine++;
      if (type !== "del") bLine++;
    }
  };
  return ranges.map(([s, e]) => {
    const slice = ops.slice(s, e + 1);
    // Where each side starts: the first line of that side in the hunk, or
    // the line before when the hunk has none of it (unified diff rule).
    advance(s);
    const aStart = aLine;
    const bStart = bLine;
    advance(e + 1);
    const aLen = aLine - aStart;
    const bLen = bLine - bStart;
    const range = (start: number, len: number) => `${len === 0 ? start : start + 1},${len}`;
    return { header: `@@ -${range(aStart, aLen)} +${range(bStart, bLen)} @@`, ops: slice };
  });
}

/**
 * A unified diff, as `diff -u` writes it, ready to paste in a review or, from
 * the operations of patchOps, to apply as a patch.
 */
export function unifiedDiff(ops: readonly Op[], nameA = "a", nameB = "b", context = 3): string {
  const hs = hunks(ops, context);
  if (hs.length === 0) return "";
  const sign = { equal: " ", del: "-", add: "+" } as const;
  const body = hs.flatMap((h) => [
    h.header,
    ...h.ops.map((o) => sign[o.type] + o.text + (o.noEol ? NO_EOL : "")),
  ]);
  return `${[`--- ${nameA}`, `+++ ${nameB}`, ...body].join("\n")}\n`;
}
