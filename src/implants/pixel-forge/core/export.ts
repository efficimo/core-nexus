import { type Grid, getCell } from "./grid";
import { encodePng } from "./png";

/**
 * The exports of the forge, each the same as the logo scripts produce
 * (logos/): gen-80.py and gen-24.py for SVG and PNG. The input is the
 * flattened grid.
 */

/**
 * SVG: one `<rect>` per run of lit cells of a row, crisp edges, current
 * colour, transparent background, viewBox on the grid. Byte for byte what
 * gen-80.py / gen-24.py write.
 */
export function toSvg(g: Grid): string {
  const rects: string[] = [];
  for (let y = 0; y < g.h; y++) {
    let x = 0;
    while (x < g.w) {
      if (getCell(g, x, y) === 1) {
        const s = x;
        while (x < g.w && getCell(g, x, y) === 1) x++;
        rects.push(`<rect x="${s}" y="${y}" width="${x - s}" height="1"/>`);
      } else x++;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.w} ${g.h}" ` +
    `shape-rendering="crispEdges" fill="currentColor">\n${rects.join("\n")}\n</svg>\n`
  );
}

export type PngBackground = "transparent" | "black";

/** Default PNG factor: 10, the cell of the logo spec (80 → 800 px). */
export const PNG_SCALE = 10;

/**
 * PNG: white cells, enlarged by a whole factor in nearest-neighbour, on a
 * transparent background (`<name>.png`) or on black (`-on-black.png`).
 */
export function toPng(g: Grid, scale = PNG_SCALE, background: PngBackground = "transparent") {
  const k = Math.max(1, Math.round(scale));
  const width = g.w * k;
  const height = g.h * k;
  const data = new Uint8Array(width * height * 4);
  const bgAlpha = background === "black" ? 255 : 0;
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const i = (py * width + px) * 4;
      const on = getCell(g, Math.floor(px / k), Math.floor(py / k)) === 1;
      const c = on ? 255 : 0;
      data[i] = c;
      data[i + 1] = c;
      data[i + 2] = c;
      data[i + 3] = on ? 255 : bgAlpha;
    }
  }
  return encodePng({ width, height, data });
}
