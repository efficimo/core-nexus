import { type Grid, getCell, inBounds, type Point, setCells } from "./grid";

/**
 * The cells of the segment from (x0, y0) to (x1, y1), both ends included:
 * Bresenham's integer algorithm, valid in every octant. The path has no
 * doubled corners: each step moves one cell, straight or diagonal.
 */
export function bresenham(x0: number, y0: number, x1: number, y1: number): Point[] {
  const out: Point[] = [];
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    out.push([x, y]);
    if (x === x1 && y === y1) return out;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

/**
 * The cells of the rectangle spanned by two opposite corners, in any
 * order: its one-cell outline, or every cell when `filled`.
 */
export function rectCells(x0: number, y0: number, x1: number, y1: number, filled = false): Point[] {
  const [l, r] = x0 <= x1 ? [x0, x1] : [x1, x0];
  const [t, b] = y0 <= y1 ? [y0, y1] : [y1, y0];
  const out: Point[] = [];
  for (let y = t; y <= b; y++) {
    for (let x = l; x <= r; x++) {
      if (filled || y === t || y === b || x === l || x === r) out.push([x, y]);
    }
  }
  return out;
}

/**
 * The region reached from (x, y) through cells of the same value, by the
 * four side neighbours (never the diagonals: a one-cell diagonal line is a
 * wall). Empty when the start is outside the grid.
 */
export function floodRegion(g: Grid, x: number, y: number): Point[] {
  if (!inBounds(g, x, y)) return [];
  const target = getCell(g, x, y);
  const seen = new Uint8Array(g.w * g.h);
  const out: Point[] = [];
  const stack: number[] = [y * g.w + x];
  seen[y * g.w + x] = 1;
  while (stack.length > 0) {
    const i = stack.pop() as number;
    const cx = i % g.w;
    const cy = (i - cx) / g.w;
    out.push([cx, cy]);
    for (const [nx, ny] of [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ] as const) {
      if (!inBounds(g, nx, ny)) continue;
      const j = ny * g.w + nx;
      if (seen[j] === 1 || g.cells[j] !== target) continue;
      seen[j] = 1;
      stack.push(j);
    }
  }
  return out;
}

/**
 * Flood fill: the region of (x, y) set to `value`. With `mirror`, the
 * region of the reflected start is filled too (a region is not always
 * symmetric when the drawing is not).
 */
export function floodFill(g: Grid, x: number, y: number, value: 0 | 1, mirror = false): Grid {
  let next = setCells(g, floodRegion(g, x, y), value);
  if (mirror) next = setCells(next, floodRegion(next, g.w - 1 - x, y), value);
  return next;
}
