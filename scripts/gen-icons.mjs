#!/usr/bin/env node
/**
 * Generates the favicon and the SPA / PWA icons from the pixel grids
 * of Pixel Forge (src/implants/pixel-forge/templates: duck-80.txt, the 46 x 46
 * duck anchored at (17, 17), and duck-24.txt, redrawn by hand for small sizes;
 * copies of the logo sources), which the logo and the forge read too.
 *
 * One set per phosphor (src/ds/styles/phosphors.ts): white at the root of
 * public/ (the default), the others under public/icons/<phosphor>/, with
 * the same names. The page and the manifest follow the stored phosphor
 * (phosphorBoot.ts, vite.config.ts).
 *
 * Strict pixel art: paper on ink, no anti-aliasing. Every size is the grid
 * scaled by the largest whole factor that fits (nearest neighbour), centred
 * on ink: a rounded tile with a transparent margin for the installed app
 * (pwa-*.png), a solid square where the system cuts the shape itself
 * (apple-touch, maskable). Nothing is resized with interpolation.
 *
 *   node scripts/gen-icons.mjs        → writes public/
 *
 * No dependency: PNG and ICO (PNG entries) are encoded here, with zlib.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { PHOSPHORS } from "../src/ds/styles/phosphors.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, "..", "public");
const GRIDS = join(HERE, "..", "src", "implants", "pixel-forge", "templates");

/** A grid of booleans, cropped to its lit cells. */
function readGrid(file) {
  const rows = readFileSync(join(GRIDS, file), "utf8")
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

/**
 * The tab icon's layers, no square: the lit cells in paper; in ink, the
 * inside of the drawing (what the outside cannot reach without crossing a
 * line, 4-connected) and a band of one cell around it (8-connected);
 * transparent elsewhere. The grid gains one cell on each side for the band.
 * 0 transparent, 1 ink, 2 paper.
 */
function silhouette(grid) {
  const w = grid.w + 2;
  const h = grid.h + 2;
  const lit = (x, y) => x >= 1 && y >= 1 && x <= grid.w && y <= grid.h && grid.cells[y - 1][x - 1];
  const out = Array.from({ length: h }, () => new Array(w).fill(false));
  const todo = [[0, 0]];
  out[0][0] = true;
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || out[ny][nx] || lit(nx, ny)) continue;
      out[ny][nx] = true;
      todo.push([nx, ny]);
    }
  }
  const near = (x, y) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (lit(x + dx, y + dy)) return true;
    return false;
  };
  const layers = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => (lit(x, y) ? 2 : !out[y][x] || near(x, y) ? 1 : 0)),
  );
  return { w, h, layers };
}

/** "#rrggbb" → 0xrrggbbff. */
const rgba = (hex) => ((Number.parseInt(hex.slice(1), 16) << 8) | 0xff) >>> 0;

/** RGBA pixels: the grid scaled by k, centred, paper on solid ink. */
function raster(grid, size, k, colors) {
  if (k < 1) throw new Error(`grid ${grid.w}x${grid.h} does not fit in ${size}px`);
  const px = Buffer.alloc(size * size * 4);
  const ink = rgba(colors.ink);
  const paper = rgba(colors.paper);
  for (let i = 0; i < size * size; i++) px.writeUInt32BE(ink, i * 4);
  const ox = Math.floor((size - grid.w * k) / 2);
  const oy = Math.floor((size - grid.h * k) / 2);
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      if (!grid.cells[y][x]) continue;
      for (let dy = 0; dy < k; dy++) {
        for (let dx = 0; dx < k; dx++) {
          px.writeUInt32BE(paper, ((oy + y * k + dy) * size + ox + x * k + dx) * 4);
        }
      }
    }
  }
  return px;
}

/** The app tile: its side in the icon, and its corner radius in the tile. */
const TILE = 7 / 8;
const TILE_RADIUS = 0.22;

/**
 * RGBA pixels of the app icon: `raster` cut to a centred rounded tile,
 * transparent around. The corners are stepped in cells of the drawing (k
 * pixels), and the tile counts an even number of them, like the grid.
 */
function rasterTile(grid, size, k, colors) {
  const px = raster(grid, size, k, colors);
  const n = 2 * Math.floor((size * TILE) / k / 2);
  const r = Math.round(n * TILE_RADIUS);
  const o = (size - n * k) / 2;
  // How far the centre of cell `c` goes into a corner's square, on one axis.
  const into = (c) => Math.max(r - (c + 0.5), c + 0.5 - (n - r), 0);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = Math.floor((x - o) / k);
      const cy = Math.floor((y - o) / k);
      const inside = cx >= 0 && cy >= 0 && cx < n && cy < n && Math.hypot(into(cx), into(cy)) <= r;
      if (!inside) px.writeUInt32BE(0, (y * size + x) * 4);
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

/**
 * RGBA pixels of the tab icon: the silhouette of `grid` scaled by k, the
 * drawing centred as in `raster`; the band may be cut at the edges.
 */
function rasterTab(grid, size, k, colors) {
  if (k < 1) throw new Error(`grid ${grid.w}x${grid.h} does not fit in ${size}px`);
  const sil = silhouette(grid);
  const px = Buffer.alloc(size * size * 4); // transparent
  const fill = [0, rgba(colors.ink), rgba(colors.paper)];
  const ox = Math.floor((size - grid.w * k) / 2) - k;
  const oy = Math.floor((size - grid.h * k) / 2) - k;
  for (let y = 0; y < sil.h; y++) {
    for (let x = 0; x < sil.w; x++) {
      const v = sil.layers[y][x];
      if (!v) continue;
      for (let dy = 0; dy < k; dy++) {
        for (let dx = 0; dx < k; dx++) {
          const X = ox + x * k + dx;
          const Y = oy + y * k + dy;
          if (X >= 0 && Y >= 0 && X < size && Y < size) px.writeUInt32BE(fill[v], (Y * size + X) * 4);
        }
      }
    }
  }
  return px;
}

/** RGBA PNG, with its alpha: the tab icon and the app tile. */
function pngAlpha(rgba, size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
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

/** Merged horizontal runs of the cells where `on(x, y)`, as <rect>s, shifted by `d`. */
function runs(w, h, on, d) {
  const rects = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      let end = x;
      while (end + 1 < w && on(end + 1, y)) end++;
      rects.push(`<rect x="${x + d}" y="${y + d}" width="${end - x + 1}" height="1"/>`);
      x = end;
    }
  }
  return rects.join("");
}

/**
 * The tab icon in SVG, no square: the ink silhouette (inside and band, see
 * `silhouette`), the lit cells in paper over it, transparent around.
 */
function svg(grid, margin, colors) {
  const n = Math.max(grid.w, grid.h) + 2 * margin;
  const sil = silhouette(grid);
  const d = margin - 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">
<g fill="${short(colors.ink)}">${runs(sil.w, sil.h, (x, y) => sil.layers[y][x] === 1, d)}</g>
<g fill="${short(colors.paper)}">${runs(sil.w, sil.h, (x, y) => sil.layers[y][x] === 2, d)}</g>
</svg>
`;
}

/** "#ffffff" → "#fff" when it can (keeps the white set as it was). */
const short = (hex) => (/^#(.)\1(.)\2(.)\3$/.test(hex) ? `#${hex[1]}${hex[3]}${hex[5]}` : hex);

/** The tab icon (favicon.ico entries): the silhouette, transparent around. */
function tabIcon(grid, size, opts, colors) {
  const k = factor(grid, size, opts);
  return { size, k, data: pngAlpha(rasterTab(grid, size, k, colors), size) };
}

/** The app icon: `grid` on a rounded tile, transparent around. */
function tileIcon(grid, size, opts, colors) {
  const k = factor(grid, size, opts);
  return { size, k, data: pngAlpha(rasterTile(grid, size, k, colors), size) };
}

/** One opaque PNG: `grid` at the largest whole factor that fits. */
function icon(grid, size, opts, colors) {
  const k = factor(grid, size, opts);
  return { size, k, data: png(raster(grid, size, k, colors), size) };
}

// Sizes below ~64 px use the 24 grid (FORMAT-logo-pixel.md, small sizes):
// a cell of the 46 drawing would fall under a screen pixel. The ICO has no
// 16 px entry: no grid fits 16 px at a whole factor, so the browser picks 24
// or 32 rather than a smoothed reduction.
function write(phosphor, colors) {
  const dir = phosphor === "white" ? PUBLIC : join(PUBLIC, "icons", phosphor);
  mkdirSync(dir, { recursive: true });
  const outputs = {
    // The margins leave the duck 72 to 82 % of the tile, by the whole factor.
    "pwa-64x64.png": tileIcon(DUCK, 64, { margin: 8 }, colors),
    "pwa-192x192.png": tileIcon(DUCK, 192, { margin: 24 }, colors),
    "pwa-512x512.png": tileIcon(DUCK, 512, { margin: 80 }, colors),
    "apple-touch-icon-180x180.png": icon(DUCK, 180, { margin: 16 }, colors),
    // Safe zone: the centred circle of 80 % of the size.
    "maskable-icon-512x512.png": icon(DUCK, 512, { safe: 512 * 0.8 }, colors),
  };
  const icoEntries = [
    // The tab: no square, a band of ink around the drawing (cut at 24 px).
    tabIcon(DUCK_SMALL, 24, {}, colors),
    tabIcon(DUCK_SMALL, 32, { margin: 2 }, colors),
    tabIcon(DUCK, 48, { margin: 1 }, colors),
  ];
  for (const [name, { data, k, size }] of Object.entries(outputs)) {
    writeFileSync(join(dir, name), data);
    console.log(`${phosphor.padEnd(6)} ${name.padEnd(30)} ${size}px  x${k}`);
  }
  writeFileSync(join(dir, "favicon.ico"), ico(icoEntries));
  console.log(`${phosphor.padEnd(6)} favicon.ico                    ${icoEntries.map((e) => `${e.size}px x${e.k}`).join(", ")}`);
  // The tab icon: the 24 grid on a 32 square, exact at 32 and 64 px. The 46
  // drawing blurs below ~64 px; no grid is exact at 16 px.
  writeFileSync(join(dir, "icon.svg"), svg(DUCK_SMALL, 4, colors));
  console.log(`${phosphor.padEnd(6)} icon.svg                       24 grid on 32`);
}

for (const [phosphor, colors] of Object.entries(PHOSPHORS)) write(phosphor, colors);
