/**
 * The forge's grid: the design system's pixel grid (ds grid.ts, the one
 * model of the pixel art), drawn in ink only: 1 lit, 0 off. Treated as
 * immutable: every operation returns a new grid, so a snapshot of the
 * document is a plain reference (history, layers). The model is imported
 * from its module, not from the design system's entry point (which loads
 * fonts): the tests run this file under node.
 */
import {
  cellsOf,
  type Grid,
  INK,
  inBounds,
  type Point,
  placeGrid,
} from "../../../ds/components/icons/grid";

export {
  createGrid,
  fromRows,
  type Grid,
  inBounds,
  type Point,
  placeGrid,
  toRows,
} from "../../../ds/components/icons/grid";

/** Bounds of a free-format grid, in cells (brief: 8 to 128). */
export const GRID_LIMITS = { min: 8, max: 128 } as const;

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
  for (const c of g.cells) if (c === INK) n++;
  return n;
}

/** The lit cells, row by row, left to right. */
export function litCells(g: Grid): Point[] {
  return cellsOf(g, INK);
}

export function sameGrid(a: Grid, b: Grid): boolean {
  if (a.w !== b.w || a.h !== b.h) return false;
  for (let i = 0; i < a.cells.length; i++) if (a.cells[i] !== b.cells[i]) return false;
  return true;
}

/** The grid resized to `w` x `h`, the drawing kept centred (cut or padded). */
export function resizeGrid(g: Grid, w: number, h: number): Grid {
  return placeGrid(g, w, h, Math.floor((w - g.w) / 2), Math.floor((h - g.h) / 2));
}
