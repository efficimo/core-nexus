#!/usr/bin/env node
/**
 * Generates the favicon and the SPA / PWA icons from the pixel grids
 * (scripts/icons/duck-80.txt, the 46 x 46 duck anchored at (17, 17), and
 * duck-24.txt, redrawn by hand for small sizes; copies of the logo sources).
 *
 * Strict pixel art: white on black, no anti-aliasing. Every size is the grid
 * scaled by the largest whole factor that fits (nearest neighbour), centred
 * on a solid black square. Nothing is resized with interpolation.
 *
 *   node scripts/gen-icons.mjs        → writes public/
 *
 * No dependency: PNG and ICO (PNG entries) are encoded here, with zlib.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, "..", "public");

/** A grid of booleans, cropped to its lit cells. */
function readGrid(file) {
  const rows = readFileSync(join(HERE, "icons", file), "utf8")
    .split("\n")
    .filter((l) => l.trim());
  const lit = [];
  rows.forEach((row, y) => {
    [...row].forEach((c, x) => {
      if (c === "#") lit.push([x, y]);
    });
  });
  const x0 = Math.min(...lit.map((p) => p[0]));
  const y0 = Math.min(...lit.map((p) => p[1]));
  const w = Math.max(...lit.map((p) => p[0])) - x0 + 1;
  const h = Math.max(...lit.map((p) => p[1])) - y0 + 1;
  const cells = Array.from({ length: h }, () => new Array(w).fill(false));
  for (const [x, y] of lit) cells[y - y0][x - x0] = true;
  return { w, h, cells };
}

const DUCK = readGrid("duck-80.txt"); // 46 x 46
const DUCK_SMALL = readGrid("duck-24.txt"); // 24 x 24

/**
 * Largest whole factor such that the scaled grid fits in `size`, with at
 * least `margin` pixels around it and, if `safe` is given, all lit cells
 * inside the centred circle of that diameter (maskable icons).
 */
function factor(grid, size, { margin = 0, safe } = {}) {
  for (let k = Math.floor((size - 2 * margin) / Math.max(grid.w, grid.h)); k >= 1; k--) {
    if (!safe) return k;
    const ox = (size - grid.w * k) / 2;
    const oy = (size - grid.h * k) / 2;
    const r = safe / 2;
    let inside = true;
    for (let y = 0; y < grid.h && inside; y++) {
      for (let x = 0; x < grid.w && inside; x++) {
        if (!grid.cells[y][x]) continue;
        // Farthest corner of the cell from the centre.
        for (const [cx, cy] of [
          [x, y],
          [x + 1, y],
          [x, y + 1],
          [x + 1, y + 1],
        ]) {
          if (Math.hypot(ox + cx * k - size / 2, oy + cy * k - size / 2) > r) inside = false;
        }
      }
    }
    if (inside) return k;
  }
  return 0;
}

/** RGBA pixels: the grid scaled by k, centred, white on solid black. */
function raster(grid, size, k) {
  if (k < 1) throw new Error(`grid ${grid.w}x${grid.h} does not fit in ${size}px`);
  const px = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) px.writeUInt32BE(0x000000ff, i * 4);
  const ox = Math.floor((size - grid.w * k) / 2);
  const oy = Math.floor((size - grid.h * k) / 2);
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (!grid.cells[y][x]) continue;
      for (let dy = 0; dy < k; dy++) {
        for (let dx = 0; dx < k; dx++) {
          px.writeUInt32BE(0xffffffff, ((oy + y * k + dy) * size + ox + x * k + dx) * 4);
        }
      }
    }
  }
  return px;
}

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Opaque RGB PNG (no alpha: apple-touch and maskable must be solid). */
function png(rgba, size) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      rgba.copy(raw, y * (size * 3 + 1) + 1 + x * 3, (y * size + x) * 4, (y * size + x) * 4 + 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** ICO holding PNG entries (supported by every current browser). */
function ico(entries) {
  const head = Buffer.alloc(6 + 16 * entries.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(entries.length, 4);
  let offset = head.length;
  entries.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    head[e] = size >= 256 ? 0 : size;
    head[e + 1] = size >= 256 ? 0 : size;
    head.writeUInt16LE(1, e + 4); // planes
    head.writeUInt16LE(32, e + 6); // bit count
    head.writeUInt32LE(data.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...entries.map((e) => e.data)]);
}

/** SVG: merged runs of lit cells, crisp edges, on a solid black square. */
function svg(grid, margin) {
  const n = Math.max(grid.w, grid.h) + 2 * margin;
  const rects = [];
  grid.cells.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      let end = x;
      while (row[end + 1]) end++;
      rects.push(`<rect x="${x + margin}" y="${y + margin}" width="${end - x + 1}" height="1"/>`);
      x = end;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">
<rect width="${n}" height="${n}" fill="#000"/>
<g fill="#fff">${rects.join("")}</g>
</svg>
`;
}

/** One opaque PNG: `grid` at the largest whole factor that fits. */
function icon(grid, size, opts) {
  const k = factor(grid, size, opts);
  return { size, k, data: png(raster(grid, size, k), size) };
}

// Sizes below ~64 px use the 24 grid (FORMAT-logo-pixel.md, small sizes):
// a cell of the 46 drawing would fall under a screen pixel. The ICO has no
// 16 px entry: no grid fits 16 px at a whole factor, so the browser picks 24
// or 32 rather than a smoothed reduction.
const outputs = {
  "pwa-64x64.png": icon(DUCK, 64, { margin: 2 }),
  "pwa-192x192.png": icon(DUCK, 192, { margin: 4 }),
  "pwa-512x512.png": icon(DUCK, 512, { margin: 4 }),
  "apple-touch-icon-180x180.png": icon(DUCK, 180, { margin: 16 }),
  // Safe zone: the centred circle of 80 % of the size.
  "maskable-icon-512x512.png": icon(DUCK, 512, { safe: 512 * 0.8 }),
};
const icoEntries = [
  icon(DUCK_SMALL, 24),
  icon(DUCK_SMALL, 32, { margin: 2 }),
  icon(DUCK, 48, { margin: 1 }),
];

for (const [name, { data, k, size }] of Object.entries(outputs)) {
  writeFileSync(join(PUBLIC, name), data);
  console.log(`${name.padEnd(30)} ${size}px  x${k}`);
}
writeFileSync(join(PUBLIC, "favicon.ico"), ico(icoEntries));
console.log(`favicon.ico                    ${icoEntries.map((e) => `${e.size}px x${e.k}`).join(", ")}`);
// The tab icon: the 24 grid on a 32 square, exact at 32 and 64 px. The 46
// drawing blurs below ~64 px; no grid is exact at 16 px.
writeFileSync(join(PUBLIC, "icon.svg"), svg(DUCK_SMALL, 4));
console.log("icon.svg                       24 grid on 32");
