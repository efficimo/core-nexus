/**
 * The pixel grid: the one model of the pixel art, for the design system
 * (icons, cursors, sprites) and for Pixel Forge. `w` x `h` cells, row-major,
 * one byte each: 0 empty (transparent), 1 ink, 2 paper. Paper only appears
 * in the cursors; an icon or a Forge drawing is ink on nothing. Treated as
 * immutable: an operation returns a new grid.
 *
 * Text is the source and the interchange format (`.txt`, the Pixel Forge
 * format and the logo sources): one row per line, `#` ink, `o` paper, `.`
 * empty. Inside, a grid; on screen, an SVG path. The icons and cursors of
 * the source are compiled at build time (`?pixel`, `?pixel-cursor`, vite.ts):
 * the app ships their paths, not their text.
 *
 * No import: node runs this module as it is (cursors/generate.mjs, the Vite
 * config, the tests).
 */

export const EMPTY = 0;
export const INK = 1;
export const PAPER = 2;
export type Cell = typeof EMPTY | typeof INK | typeof PAPER;

export type Grid = {
  readonly w: number;
  readonly h: number;
  readonly cells: Uint8Array;
};

export type Point = readonly [x: number, y: number];

/** Bounds of a grid's width and height, in cells. */
export const GRID_SIDE = { min: 1, max: 128 } as const;

const CHARS = [".", "#", "o"] as const;

export function createGrid(w: number, h: number): Grid {
  return { w, h, cells: new Uint8Array(w * h) };
}

export function inBounds(g: Grid, x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < g.w && y < g.h;
}

/** The cell's value, empty outside the grid. */
export function cellAt(g: Grid, x: number, y: number): Cell {
  return inBounds(g, x, y) ? ((g.cells[y * g.w + x] ?? EMPTY) as Cell) : EMPTY;
}

/** The cells holding `value`, row by row, left to right. */
export function cellsOf(g: Grid, value: Cell = INK): Point[] {
  const out: Point[] = [];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) if (g.cells[y * g.w + x] === value) out.push([x, y]);
  }
  return out;
}

/**
 * `src` pasted into a grid of `w` x `h`, its top-left corner at (`dx`, `dy`);
 * what falls outside is cut. A negative offset crops.
 */
export function placeGrid(src: Grid, w: number, h: number, dx = 0, dy = 0): Grid {
  const g = createGrid(w, h);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const v = src.cells[y * src.w + x] ?? EMPTY;
      const tx = x + dx;
      const ty = y + dy;
      if (v !== EMPTY && inBounds(g, tx, ty)) g.cells[ty * w + tx] = v;
    }
  }
  return g;
}

/* ── Text rows ──────────────────────────────────────────────────────────── */

/** The text rows of the grid: `#` ink, `o` paper, `.` empty. */
export function toRows(g: Grid): string[] {
  const rows: string[] = [];
  for (let y = 0; y < g.h; y++) {
    let row = "";
    for (let x = 0; x < g.w; x++) row += CHARS[g.cells[y * g.w + x] ?? EMPTY] ?? ".";
    rows.push(row);
  }
  return rows;
}

/** The grid of text rows; check them first ({@link rowsIssues}). */
export function fromRows(rows: readonly string[]): Grid {
  const g = createGrid(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    for (let x = 0; x < g.w; x++) {
      const c = row[x];
      if (c === "#") g.cells[y * g.w + x] = INK;
      else if (c === "o") g.cells[y * g.w + x] = PAPER;
    }
  });
  return g;
}

/** Whether the rows may hold paper (`o`): the cursors only. */
export type RowsOptions = { readonly paper?: boolean };

/**
 * What is wrong with text rows, one message per fault, worded for the
 * person who drew them; empty when they make a grid.
 */
export function rowsIssues(rows: readonly string[], { paper = false }: RowsOptions = {}): string[] {
  if (rows.length === 0) return ["The grid is empty."];
  const w = rows[0]?.length ?? 0;
  const { min, max } = GRID_SIDE;
  const issues: string[] = [];
  if (w < min || w > max || rows.length < min || rows.length > max) {
    issues.push(`The grid is ${w} × ${rows.length}; each side must be ${min} to ${max} cells.`);
  }
  const bad = paper ? /[^#o.]/ : /[^#.]/;
  const allowed = paper ? "“#”, “o” and “.”" : "“#” and “.”";
  rows.forEach((row, y) => {
    if (row.length !== w) issues.push(`Row ${y + 1} has ${row.length} cells, the first has ${w}.`);
    const x = row.search(bad);
    if (x >= 0) {
      issues.push(`Row ${y + 1}, column ${x + 1}: “${row[x]}”; only ${allowed} are allowed.`);
    }
  });
  return issues;
}

/* ── Text files ─────────────────────────────────────────────────────────── */

/**
 * A `.txt` grid split into its lines: empty lines, and spaces or a CR at the
 * ends of a line, are ignored. Two kinds of line may come before the rows,
 * for the files that need them: a comment, `#` and a space, and a header, a
 * known word and its values (`hotspot 7 7`). Any other line is a row, so a
 * stray word or a first row of paper (`ooo`) is never taken for a header. A
 * plain icon has neither, so Pixel Forge opens it as it is.
 */
export type GridText = {
  readonly rows: readonly string[];
  /** Header lines, by word: `hotspot 7 7` gives `{ hotspot: ["7", "7"] }`. */
  readonly header: Readonly<Record<string, readonly string[]>>;
};

const HEADER = /^(hotspot)((?:\s+\S+)*)$/;

export function gridText(text: string): GridText {
  const rows: string[] = [];
  const header: Record<string, string[]> = {};
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("# ")) continue;
    const h = rows.length === 0 ? HEADER.exec(line) : null;
    if (h?.[1]) {
      header[h[1]] = (h[2] ?? "").trim().split(/\s+/).filter(Boolean);
      continue;
    }
    rows.push(line);
  }
  return { rows, header };
}

export type GridResult =
  | { ok: true; grid: Grid; header: GridText["header"] }
  | { ok: false; error: string };

/** The grid of a `.txt`, or the first fault of its rows. */
export function parseGrid(text: string, options: RowsOptions = {}): GridResult {
  const { rows, header } = gridText(text);
  const [error] = rowsIssues(rows, options);
  return error === undefined ? { ok: true, grid: fromRows(rows), header } : { ok: false, error };
}

/** The `.txt` of a grid: a line feed after every row. */
export function gridToText(g: Grid): string {
  return `${toRows(g).join("\n")}\n`;
}

/* ── SVG ────────────────────────────────────────────────────────────────── */

/** A merged run of cells of one value: `w` cells from (`x`, `y`), one row high. */
export type PixelRun = { readonly x: number; readonly y: number; readonly w: number };

/** The runs of cells holding `value`, row by row, left to right. */
export function gridRuns(g: Grid, value: Cell = INK): PixelRun[] {
  const runs: PixelRun[] = [];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (g.cells[y * g.w + x] !== value) continue;
      let end = x;
      while (end + 1 < g.w && g.cells[y * g.w + end + 1] === value) end++;
      runs.push({ x, y, w: end - x + 1 });
      x = end;
    }
  }
  return runs;
}

/** One SVG path for the cells holding `value`: a closed rectangle per run. */
export function gridPath(g: Grid, value: Cell = INK): string {
  return gridRuns(g, value)
    .map(({ x, y, w }) => `M${x} ${y}h${w}v1h-${w}z`)
    .join("");
}

/* ── Icons ──────────────────────────────────────────────────────────────── */

/**
 * A pixel icon ready to draw: its size in cells and the SVG path of its ink
 * cells, in grid units. What PixelIcon takes; what `?pixel` imports give.
 */
export type PixelIconDef = {
  readonly w: number;
  readonly h: number;
  readonly d: string;
};

export function iconOf(g: Grid): PixelIconDef {
  return { w: g.w, h: g.h, d: gridPath(g) };
}

/**
 * The icon of a `.txt` (`?pixel`): ink and empty cells only, no header line.
 * Throws with the fault.
 */
export function compileIcon(text: string): PixelIconDef {
  const r = parseGrid(text);
  if (!r.ok) throw new Error(r.error);
  const words = Object.keys(r.header);
  if (words.length > 0) throw new Error(`An icon has no header line (found “${words[0]}”).`);
  return iconOf(r.grid);
}

/**
 * An icon as the domain data stores it (the implants, in JSON): its size
 * and its text rows. Kept as text: readable in the data, and the format the
 * stored icons already have.
 */
export type PixelIconJson = {
  readonly w: number;
  readonly h: number;
  readonly rows: readonly string[];
};

/** What is wrong with a stored icon, one message per fault; empty when valid. */
export function iconJsonIssues(j: PixelIconJson): string[] {
  const { min, max } = GRID_SIDE;
  const issues: string[] = [];
  for (const [key, v] of [
    ["w", j.w],
    ["h", j.h],
  ] as const) {
    if (!Number.isInteger(v) || v < min || v > max) {
      issues.push(`${key} must be a whole number from ${min} to ${max} (got ${v}).`);
    }
  }
  if (j.rows.length !== j.h) issues.push(`Expected ${j.h} rows, got ${j.rows.length}.`);
  j.rows.forEach((row, y) => {
    if (row.length !== j.w) issues.push(`Row ${y + 1}: expected ${j.w} cells, got ${row.length}.`);
  });
  // The size is checked above against w and h; keep the characters' faults.
  return [...issues, ...rowsIssues(j.rows).filter((m) => /, column \d+:/.test(m))];
}

export function toIconJson(g: Grid): PixelIconJson {
  return { w: g.w, h: g.h, rows: toRows(g) };
}

/** The grid of a stored icon, or its first fault. */
export function fromIconJson(j: PixelIconJson): GridResult {
  const [error] = iconJsonIssues(j);
  return error === undefined
    ? { ok: true, grid: fromRows(j.rows), header: {} }
    : { ok: false, error };
}

/* ── Cursors ────────────────────────────────────────────────────────────── */

/**
 * A pixel cursor (assets/cursors/*.txt): a grid of ink, paper and empty
 * cells, after a header line naming its hotspot, `hotspot x y`.
 */
export type PixelCursor = { readonly grid: Grid; readonly hotspot: Point };

/** Reads a cursor file. Throws with the fault. */
export function parseCursor(text: string): PixelCursor {
  const r = parseGrid(text, { paper: true });
  if (!r.ok) throw new Error(`Invalid pixel cursor: ${r.error}`);
  const [x, y, ...more] = (r.header.hotspot ?? []).map(Number);
  if (x === undefined || y === undefined || more.length > 0 || !inBounds(r.grid, x, y)) {
    throw new Error(`Invalid pixel cursor: "hotspot x y" must name a cell of the grid`);
  }
  return { grid: r.grid, hotspot: [x, y] };
}

/** A cursor ready to draw (`?pixel-cursor`): the paths of its ink and of its paper. */
export type PixelCursorDef = {
  readonly w: number;
  readonly h: number;
  readonly hotspot: Point;
  readonly ink: string;
  readonly paper: string;
};

export function compileCursor(text: string): PixelCursorDef {
  const { grid, hotspot } = parseCursor(text);
  return {
    w: grid.w,
    h: grid.h,
    hotspot,
    ink: gridPath(grid, INK),
    paper: gridPath(grid, PAPER),
  };
}
