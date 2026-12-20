/**
 * Animated sprites as text grids, the format of the cursors (assets/cursors)
 * and of the pixel icons, editable by hand or in Pixel Forge: `#` lit, `.`
 * off, one row per line. Lines starting with `# ` are comments, `size W H`
 * gives the size, and `frame N` starts frame N, its rows following.
 */
import type { PixelGrid } from "../components/icons/pixelIcon";

export type Sprite = {
  width: number;
  height: number;
  frames: readonly PixelGrid[];
};

const ROW = /^[.#]+$/;

export function parseSprite(text: string): Sprite {
  const frames: string[][] = [];
  let width = 0;
  let height = 0;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("# ")) continue;
    const size = line.match(/^size\s+(\d+)\s+(\d+)$/);
    if (size) {
      width = Number(size[1]);
      height = Number(size[2]);
      continue;
    }
    if (/^frame\s+\d+$/.test(line)) {
      frames.push([]);
      continue;
    }
    if (ROW.test(line)) frames[frames.length - 1]?.push(line);
  }
  for (const [i, f] of frames.entries()) {
    if (f.length !== height || f.some((r) => r.length !== width)) {
      throw new Error(`sprite: frame ${i} is not ${width} x ${height}`);
    }
  }
  return { width, height, frames };
}

/** Lit cells of a frame, as [x, y] pairs. */
export function litCells(grid: PixelGrid): [number, number][] {
  const cells: [number, number][] = [];
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "#") cells.push([x, y]);
  });
  return cells;
}
