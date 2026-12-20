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

/**
 * A `.txt` grid read as text: the format of Pixel Forge and of the logo
 * sources (logos/), one row per line, `#` lit and `.` off; empty lines
 * and spaces at the ends of a line are ignored. Two kinds of line may come
 * before the rows, for the files that need them (the cursors): a comment,
 * `#` and a space, and a header, a word and its values (`hotspot 7 7`).
 * A plain icon has neither, so Pixel Forge opens it as it is.
 * `cells`: the characters a row may hold, `#.` for an icon (the cursors
 * add `o`, their paper); rows are checked by {@link pixelIcon} downstream.
 */
export type GridText = {
  readonly rows: readonly string[];
  /** Header lines, by word: `hotspot 7 7` gives `{ hotspot: ["7", "7"] }`. */
  readonly header: Readonly<Record<string, readonly string[]>>;
};

const HEADER = /^([a-z][\w-]*)((?:\s+\S+)*)$/;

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

/** The icon of a `.txt` grid ({@link gridText}), checked by {@link pixelIcon}. */
export function pixelIconText(text: string): PixelIconDef {
  return pixelIcon(gridText(text).rows);
}

/**
 * A pixel cursor (assets/cursors/*.txt): a grid with a third state, and its
 * hotspot in a header line before the rows (`hotspot x y`). `#` ink, `o`
 * paper, `.` transparent. Read as two pixel icons laid on each other, ink
 * and paper, each checked by {@link pixelIcon}: one parser and one check
 * for icons and cursors. CSS `cursor` needs an image file, hence the SVG
 * files that generate.mjs draws from them; the phosphor redraws them.
 */
export type PixelCursor = {
  readonly hotspot: readonly [number, number];
  /** The `#` cells. */
  readonly ink: PixelIconDef;
  /** The `o` cells. */
  readonly paper: PixelIconDef;
};

export function pixelCursor(text: string): PixelCursor {
  const { rows, header } = gridText(text);
  const [x, y, ...more] = (header.hotspot ?? []).map(Number);
  const w = rows[0]?.length ?? 0;
  if (
    x === undefined ||
    y === undefined ||
    more.length > 0 ||
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0 ||
    x >= w ||
    y >= rows.length
  ) {
    throw new Error(`Invalid pixel cursor: "hotspot x y" must name a cell of the grid`);
  }
  const bad = rows.findIndex((r) => /[^#o.]/.test(r));
  if (bad >= 0)
    throw new Error(`Invalid pixel cursor: row ${bad}: only "#", "o" and "." are allowed`);
  const layer = (c: string) =>
    pixelIcon(rows.map((r) => r.replace(/[^.]/g, (m) => (m === c ? "#" : "."))));
  return { hotspot: [x, y], ink: layer("#"), paper: layer("o") };
}
