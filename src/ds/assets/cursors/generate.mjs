#!/usr/bin/env node
/**
 * Pixel cursors: turns each text grid of this folder into two SVG files.
 *
 * Source `<name>.txt`, read by pixelCursor() (components/icons/pixelIcon.ts,
 * the parser and the checks of the pixel icons): comment lines start with
 * `#` followed by a space, then `hotspot x y`, then 16 rows of 16
 * characters: `#` = ink, `o` = paper, `.` = transparent.
 *
 * Output: `<name>.svg` (16 x 16) and `<name>@2x.svg` (32 x 32, the same
 * grid at twice the size: nearest neighbour, every pixel a 2 x 2 square).
 * Each lit run of a row becomes one rectangle; crispEdges, no anti-aliasing.
 * Prints the CSS token of each cursor, as tokens.css declares it.
 *
 * Run: node src/ds/assets/cursors/generate.mjs (Node strips the types of
 * the .ts module it imports).
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pixelCursor } from "../../components/icons/pixelIcon.ts";

const DIR = dirname(fileURLToPath(import.meta.url));
const SIZE = 16;
const COLORS = { "#": "#000", o: "#fff" };

function parse(file) {
  const cursor = pixelCursor(readFileSync(join(DIR, file), "utf8"));
  if (cursor.ink.w !== SIZE || cursor.ink.h !== SIZE) {
    throw new Error(`${file}: expected ${SIZE} rows of ${SIZE} characters`);
  }
  // Back to one grid of three states, ink over paper.
  const rows = cursor.ink.rows.map((r, y) =>
    [...r]
      .map((c, x) => (c === "#" ? "#" : cursor.paper.rows[y]?.[x] === "#" ? "o" : "."))
      .join(""),
  );
  return { hotspot: cursor.hotspot, rows };
}

function svg(name, rows, scale) {
  const out = [];
  for (const [char, fill] of Object.entries(COLORS)) {
    const rects = [];
    rows.forEach((row, y) => {
      let x = 0;
      while (x < SIZE) {
        if (row[x] !== char) {
          x++;
          continue;
        }
        const start = x;
        while (x < SIZE && row[x] === char) x++;
        rects.push(`<rect x="${start}" y="${y}" width="${x - start}" height="1"/>`);
      }
    });
    if (rects.length) out.push(`<g fill="${fill}">${rects.join("")}</g>`);
  }
  const px = SIZE * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${SIZE} ${SIZE}" shape-rendering="crispEdges"><title>${name} cursor</title>${out.join("")}</svg>\n`;
}

const FALLBACK = {
  default: "default",
  pointer: "pointer",
  text: "text",
  "not-allowed": "not-allowed",
  crosshair: "crosshair",
  progress: "progress",
  grab: "grab",
  grabbing: "grabbing",
};

for (const file of readdirSync(DIR)
  .filter((f) => f.endsWith(".txt"))
  .sort()) {
  const name = file.slice(0, -4);
  const { hotspot, rows } = parse(file);
  writeFileSync(join(DIR, `${name}.svg`), svg(name, rows, 1));
  writeFileSync(join(DIR, `${name}@2x.svg`), svg(name, rows, 2));
  const [x, y] = hotspot;
  console.log(
    `--cursor-${name}: image-set(url("../assets/cursors/${name}.svg") 1x, url("../assets/cursors/${name}@2x.svg") 2x) ${x} ${y}, ${FALLBACK[name] ?? "default"};`,
  );
}
