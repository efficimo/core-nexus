/**
 * Animated sprites as text grids, the format of the cursors (assets/cursors)
 * and of the pixel icons, editable by hand or in Pixel Forge: `#` lit, `.`
 * off, one row per line. Lines starting with `# ` are comments, `size W H`
 * gives the size, and `frame N` starts frame N, its rows following. Each
 * frame is a pixel grid (components/icons/grid.ts), checked like an icon.
 */
import { cellsOf, fromRows, type Grid, type Point, rowsIssues } from "../components/icons/grid";

export type Sprite = {
  width: number;
  height: number;
  frames: readonly Grid[];
};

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
    frames[frames.length - 1]?.push(line);
  }
  return {
    width,
    height,
    frames: frames.map((rows, i) => {
      const [issue] = rowsIssues(rows);
      if (issue !== undefined) throw new Error(`sprite: frame ${i}: ${issue}`);
      if (rows.length !== height || rows[0]?.length !== width) {
        throw new Error(`sprite: frame ${i} is not ${width} x ${height}`);
      }
      return fromRows(rows);
    }),
  };
}

/** Lit cells of a frame, as [x, y] pairs. */
export function litCells(grid: Grid): Point[] {
  return cellsOf(grid);
}
