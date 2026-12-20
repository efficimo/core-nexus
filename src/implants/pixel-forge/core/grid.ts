/**
 * The 1-bit grid of the forge: `w` x `h` cells, row-major, 1 lit and 0 off.
 * Treated as immutable: every operation returns a new grid, so a snapshot
 * of the document is a plain reference (history, layers).
 */
export type Grid = {
  readonly w: number;
  readonly h: number;
  readonly cells: Uint8Array;
};

export type Point = readonly [x: number, y: number];

/** Bounds of a free-format grid, in cells (brief: 8 to 128). */
export const GRID_LIMITS = { min: 8, max: 128 } as const;

export function createGrid(w: number, h: number): Grid {
  return { w, h, cells: new Uint8Array(w * h) };
}

export function inBounds(g: Grid, x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < g.w && y < g.h;
}

/** The cell's value, 0 outside the grid. */
export function getCell(g: Grid, x: number, y: number): 0 | 1 {
  return inBounds(g, x, y) && g.cells[y * g.w + x] === 1 ? 1 : 0;
}

/**
 * The grid with `points` set to `value`; points outside are ignored. With
 * `mirror`, each point's horizontal reflection (w − 1 − x) is set too.
 * Returns the same grid when nothing changes, so a no-op stroke adds no
 * history step.
 */
export function setCells(g: Grid, points: Iterable<Point>, value: 0 | 1, mirror = false): Grid {
  let cells: Uint8Array | null = null;
  const put = (x: number, y: number) => {
    if (!inBounds(g, x, y)) return;
    const i = y * g.w + x;
    if ((cells ?? g.cells)[i] === value) return;
    cells ??= g.cells.slice();
    cells[i] = value;
  };
  for (const [x, y] of points) {
    put(x, y);
    if (mirror) put(g.w - 1 - x, y);
  }
  return cells ? { w: g.w, h: g.h, cells } : g;
}

/** Number of lit cells. */
export function litCount(g: Grid): number {
  let n = 0;
  for (const c of g.cells) n += c;
  return n;
}

/** The lit cells, row by row, left to right. */
export function litCells(g: Grid): Point[] {
  const out: Point[] = [];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) if (g.cells[y * g.w + x] === 1) out.push([x, y]);
  }
  return out;
}

export function sameGrid(a: Grid, b: Grid): boolean {
  if (a.w !== b.w || a.h !== b.h) return false;
  for (let i = 0; i < a.cells.length; i++) if (a.cells[i] !== b.cells[i]) return false;
  return true;
}

/** The text rows of the grid, `#` lit and `.` off. */
export function toRows(g: Grid): string[] {
  const rows: string[] = [];
  for (let y = 0; y < g.h; y++) {
    let row = "";
    for (let x = 0; x < g.w; x++) row += g.cells[y * g.w + x] === 1 ? "#" : ".";
    rows.push(row);
  }
  return rows;
}

/** The grid of text rows; the rows must be checked beforehand (see txt.ts). */
export function fromRows(rows: readonly string[]): Grid {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const g = createGrid(w, h);
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) if (row[x] === "#") g.cells[y * w + x] = 1;
  });
  return g;
}

/**
 * `src` pasted into a grid of `w` x `h`, its top-left corner at (`dx`, `dy`);
 * what falls outside is cut. Used to anchor the 46 duck at (17, 17) and to
 * resize a free grid.
 */
export function placeGrid(src: Grid, w: number, h: number, dx = 0, dy = 0): Grid {
  const g = createGrid(w, h);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const tx = x + dx;
      const ty = y + dy;
      if (src.cells[y * src.w + x] === 1 && inBounds(g, tx, ty)) g.cells[ty * w + tx] = 1;
    }
  }
  return g;
}

/** The grid resized to `w` x `h`, the drawing kept centred (cut or padded). */
export function resizeGrid(g: Grid, w: number, h: number): Grid {
  return placeGrid(g, w, h, Math.floor((w - g.w) / 2), Math.floor((h - g.h) / 2));
}
