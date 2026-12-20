import { createGrid, type Grid, getCell, litCells } from "./grid";
import { encodePng } from "./png";

/**
 * The exports of the forge, each the same as the logo scripts produce
 * (logos/): gen-80.py and gen-24.py for SVG, PNG and k9s, gen-vox.py for
 * .vox. The input is the flattened grid.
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

/** Braille bit of the dot at (dx, dy) of a 2 x 4 cell (U+2800 block). */
const BRAILLE_BITS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
] as const;

/** The k9s logo is at most 26 columns wide. */
export const K9S_MAX_COLUMNS = 26;

export type K9s = {
  text: string;
  /** Lines over 26 columns: gen-24.py refuses them, the forge warns. */
  tooLong: number[];
};

/**
 * The k9s logo: one braille character per 2 x 4 cells (gen-24.py), with the
 * words PIXEL and ARCHITECTS beside lines 1 and 2 and an optional label
 * beside line 4. Cells beyond the grid count as off, so any size works;
 * a 24 grid gives the 12 x 6 of the script.
 */
export function toK9s(g: Grid, label = ""): K9s {
  const side: Record<number, string> = { 1: "PIXEL", 2: "ARCHITECTS", 4: label };
  const lines: string[] = [];
  const tooLong: number[] = [];
  for (let cy = 0; cy < Math.ceil(g.h / 4); cy++) {
    let s = "";
    for (let cx = 0; cx < Math.ceil(g.w / 2); cx++) {
      let v = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          if (getCell(g, cx * 2 + dx, cy * 4 + dy) === 1) v |= BRAILLE_BITS[dy]?.[dx] ?? 0;
        }
      }
      s += String.fromCodePoint(0x2800 + v);
    }
    const txt = side[cy] ?? "";
    const line = txt ? `${s} ${txt}`.trimEnd() : s;
    if ([...line].length > K9S_MAX_COLUMNS) tooLong.push(cy);
    lines.push(line);
  }
  return { text: `${lines.join("\n")}\n`, tooLong };
}

/** Default .vox thickness, in voxels (gen-vox.py). */
export const VOX_DEPTH = 4;

export type Voxel = readonly [x: number, y: number, z: number, colour: number];

export type VoxModel = {
  /** X width, Y thickness, Z height: the duck stands, front face at y = 0. */
  size: readonly [number, number, number];
  voxels: Voxel[];
};

/** Palette indexes (1-based in the voxels): white, then grey. */
export const VOX_WHITE = 1;
export const VOX_GREY = 2;
export const VOX_PALETTE = [
  [255, 255, 255, 255],
  [60, 60, 60, 255],
] as const;

/**
 * The two models of gen-vox.py, cropped to the lit cells:
 * - contour: the stroke, extruded over `depth`;
 * - plein: the stroke over the whole depth, the inside in grey, and the
 *   brain (lit cells with no outside cell among their 8 neighbours) left
 *   hollow one voxel deep on the front face.
 * Null for an empty grid (the script fails on one).
 */
export function toVoxModels(
  g: Grid,
  depth = VOX_DEPTH,
): { contour: VoxModel; plein: VoxModel } | null {
  const lit = litCells(g);
  if (lit.length === 0) return null;
  const d = Math.max(1, Math.round(depth));

  // Outside: unlit cells reached from the border by the 4 side neighbours.
  const outside = createGrid(g.w, g.h);
  const stack: [number, number][] = [];
  for (let x = 0; x < g.w; x++) stack.push([x, 0], [x, g.h - 1]);
  for (let y = 0; y < g.h; y++) stack.push([0, y], [g.w - 1, y]);
  while (stack.length > 0) {
    const [x, y] = stack.pop() as [number, number];
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
    if (outside.cells[y * g.w + x] === 1 || getCell(g, x, y) === 1) continue;
    outside.cells[y * g.w + x] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const isOutside = (x: number, y: number) => getCell(outside, x, y) === 1;

  const xs = lit.map(([x]) => x);
  const ys = lit.map(([, y]) => y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const size = [x1 - x0 + 1, d, y1 - y0 + 1] as const;
  const vox = (x: number, y: number, z: number, c: number): Voxel => [x - x0, z, y1 - y, c];

  const contour: Voxel[] = [];
  for (const [x, y] of lit) for (let z = 0; z < d; z++) contour.push(vox(x, y, z, VOX_WHITE));

  const isBrain = (x: number, y: number) => {
    if (isOutside(x, y)) return false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) if (isOutside(x + dx, y + dy)) return false;
    }
    return true;
  };
  const plein: Voxel[] = [];
  for (const [x, y] of lit) {
    const brain = isBrain(x, y);
    for (let z = brain ? 1 : 0; z < d; z++) plein.push(vox(x, y, z, VOX_WHITE));
  }
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (getCell(g, x, y) === 1 || isOutside(x, y)) continue;
      for (let z = 0; z < d; z++) plein.push(vox(x, y, z, VOX_GREY));
    }
  }
  return { contour: { size, voxels: contour }, plein: { size, voxels: plein } };
}

/**
 * A MagicaVoxel file (version 150): MAIN holding SIZE, XYZI and a 256-entry
 * RGBA palette, as gen-vox.py writes it. The voxels are written in the
 * model's order (the script's follows a Python set, so files compare by
 * content, not bytes).
 */
export function encodeVox(m: VoxModel): Uint8Array {
  const parts: number[] = [];
  const i32 = (n: number) =>
    parts.push(n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff);
  const id = (s: string) => {
    for (const ch of s) parts.push(ch.charCodeAt(0));
  };
  const sizeLen = 12;
  const xyziLen = 4 + 4 * m.voxels.length;
  const rgbaLen = 256 * 4;
  const body = 12 + sizeLen + 12 + xyziLen + 12 + rgbaLen;
  id("VOX ");
  i32(150);
  id("MAIN");
  i32(0);
  i32(body);
  id("SIZE");
  i32(sizeLen);
  i32(0);
  for (const n of m.size) i32(n);
  id("XYZI");
  i32(xyziLen);
  i32(0);
  i32(m.voxels.length);
  for (const v of m.voxels) parts.push(...v);
  id("RGBA");
  i32(rgbaLen);
  i32(0);
  for (let i = 0; i < 256; i++) parts.push(...(VOX_PALETTE[i] ?? [0, 0, 0, 255]));
  return Uint8Array.from(parts);
}

/** Reads back a file written by encodeVox or gen-vox.py (SIZE, XYZI, RGBA). */
export function decodeVox(bytes: Uint8Array): VoxModel & { palette: number[][] } {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o: number) => String.fromCharCode(...bytes.subarray(o, o + 4));
  if (tag(0) !== "VOX ") throw new Error("Not a .vox file");
  let size: [number, number, number] = [0, 0, 0];
  const voxels: Voxel[] = [];
  const palette: number[][] = [];
  // The chunks after MAIN's header (8 + 12 bytes in) are its children;
  // none of them has children of its own.
  for (let o = 20; o < bytes.length; ) {
    const t = tag(o);
    const len = v.getInt32(o + 4, true);
    const c = o + 12;
    if (t === "SIZE")
      size = [v.getInt32(c, true), v.getInt32(c + 4, true), v.getInt32(c + 8, true)];
    if (t === "XYZI") {
      const n = v.getInt32(c, true);
      for (let i = 0; i < n; i++) {
        const p = c + 4 + i * 4;
        voxels.push([bytes[p] ?? 0, bytes[p + 1] ?? 0, bytes[p + 2] ?? 0, bytes[p + 3] ?? 0]);
      }
    }
    if (t === "RGBA") {
      for (let i = 0; i < 256; i++) palette.push([...bytes.subarray(c + i * 4, c + i * 4 + 4)]);
    }
    o = c + len;
  }
  return { size, voxels, palette };
}
