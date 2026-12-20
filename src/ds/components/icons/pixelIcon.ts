/**
 * Pixel icons drawn on a text grid (`#` lit, `.` off), like the cursors and
 * the duck: each row's runs of lit cells become one rectangle of an SVG
 * path, drawn with crisp edges in currentColor.
 */
export type PixelGrid = readonly string[];

export function gridPath(grid: PixelGrid): string {
  const parts: string[] = [];
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== "#") continue;
      let end = x;
      while (row[end + 1] === "#") end++;
      parts.push(`M${x} ${y}h${end - x + 1}v1h-${end - x + 1}z`);
      x = end;
    }
  });
  return parts.join("");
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
