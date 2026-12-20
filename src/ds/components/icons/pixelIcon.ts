/**
 * Pixel icons drawn on a text grid (`#` lit, `.` off), like the cursors and
 * the duck: each row's runs of lit cells become one rectangle of an SVG
 * path, drawn with crisp edges in currentColor.
 */
export type PixelGrid = readonly string[];

/**
 * A stored pixel icon: `w` x `h` cells, one string per row, `#` lit and `.`
 * off. The same text as a `.txt` grid of the logo sources (logos/), with
 * its size spelled out so a ragged or truncated grid is caught on reading.
 * Plain rows, no compression: a 16 x 16 icon weighs about 300 bytes, and
 * only the implants store one.
 */
export type PixelIconDef = {
  readonly w: number;
  readonly h: number;
  readonly rows: readonly string[];
};

/** Bounds of a pixel icon's width and height, in cells. */
export const PIXEL_ICON_LIMITS = { min: 1, max: 128 } as const;

const ROW = /^[#.]*$/;

/**
 * What is wrong with a pixel icon, one message per fault; empty when the
 * icon is valid. The domain schema (Zod) builds on this check.
 */
export function pixelIconIssues(def: PixelIconDef): string[] {
  const { min, max } = PIXEL_ICON_LIMITS;
  const issues: string[] = [];
  for (const [key, v] of [
    ["w", def.w],
    ["h", def.h],
  ] as const) {
    if (!Number.isInteger(v) || v < min || v > max) {
      issues.push(`${key} must be a whole number from ${min} to ${max} (got ${v})`);
    }
  }
  if (def.rows.length !== def.h) {
    issues.push(`expected ${def.h} rows, got ${def.rows.length}`);
  }
  def.rows.forEach((row, y) => {
    if (row.length !== def.w) issues.push(`row ${y}: expected ${def.w} cells, got ${row.length}`);
    if (!ROW.test(row)) issues.push(`row ${y}: only "#" and "." are allowed`);
  });
  return issues;
}

/**
 * The icon of a text grid: its size is read from the rows. Throws when the
 * grid is empty, ragged or holds anything other than `#` and `.`.
 */
export function pixelIcon(rows: PixelGrid): PixelIconDef {
  const def: PixelIconDef = { w: rows[0]?.length ?? 0, h: rows.length, rows: [...rows] };
  const issues = pixelIconIssues(def);
  if (issues.length > 0) throw new Error(`Invalid pixel grid: ${issues.join("; ")}`);
  return def;
}

/** A merged run of lit cells: `w` cells from (`x`, `y`), one row high. */
export type PixelRun = { readonly x: number; readonly y: number; readonly w: number };

/** The runs of lit cells, row by row, left to right. */
export function gridRuns(grid: PixelGrid): PixelRun[] {
  const runs: PixelRun[] = [];
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== "#") continue;
      let end = x;
      while (row[end + 1] === "#") end++;
      runs.push({ x, y, w: end - x + 1 });
      x = end;
    }
  });
  return runs;
}

/** One SVG path for the whole grid: a closed rectangle per run. */
export function gridPath(grid: PixelGrid): string {
  return gridRuns(grid)
    .map(({ x, y, w }) => `M${x} ${y}h${w}v1h-${w}z`)
    .join("");
}

/** Eye, open: the content is hidden, click to show it. 11 x 7, solid pupil. */
export const EYE: PixelGrid = [
  "...#####...",
  ".##.....##.",
  "#...###...#",
  "#...###...#",
  "#...###...#",
  ".##.....##.",
  "...#####...",
];

/**
 * The grid struck through: a one-cell bar from the top-left corner to the
 * bottom-right one (Bresenham), with the cells above and below each bar
 * cell erased, so the bar stays apart from the drawing.
 */
export function strike(grid: PixelGrid): PixelGrid {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const rows = grid.map((r) => [...r]);
  for (let x = 0; x < w; x++) {
    const y = Math.round((x * (h - 1)) / (w - 1));
    for (const side of [rows[y - 1], rows[y + 1]]) if (side) side[x] = ".";
  }
  for (let x = 0; x < w; x++) {
    const y = Math.round((x * (h - 1)) / (w - 1));
    const row = rows[y];
    if (row) row[x] = "#";
  }
  return rows.map((r) => r.join(""));
}

/** Eye, struck through: the content is shown, click to hide it. */
export const EYE_OFF: PixelGrid = strike(EYE);
