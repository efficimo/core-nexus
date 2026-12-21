#!/usr/bin/env node
/**
 * Pixel icons come from `.txt` grids (the Pixel Forge format), compiled at
 * build time by the `?pixel` import (src/ds/vite.ts) and drawn by PixelIcon: src/ds/assets/icons for the
 * design system, src/components/icons for the app. This guard fails when
 * the source grows an icon of another kind:
 *
 * - a grid written in code: a string literal of `#` and `.` only, three
 *   cells or more, with at least one of each (tests excepted: they build
 *   small grids on purpose);
 * - an `<svg>` element written by hand in a component (.tsx), outside the
 *   primitives that draw one (SVG_ALLOWED below, each with its reason).
 *   SVG built as text in .ts or .mjs is left alone: the hatch tiles, the
 *   cursors in the phosphor (pixel.ts), the cursor files (generate.mjs)
 *   and Pixel Forge's export are images drawn from grids, not icons.
 *
 * Exits 1 with the offending lines. Run by `npm run check`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");

/** The files allowed to write an `<svg>`, and why. */
const SVG_ALLOWED = {
  // The primitive that draws every pixel icon.
  "src/ds/components/icons/PixelIcon.tsx": "draws the pixel icons",
  // Computed, not drawn: the ring cells of a radius (Loader, CountdownRing).
  "src/ds/components/primitives/CountdownRing.tsx": "computed ring frames",
  // The brain cells over the duck outline, both read from duck-80.txt.
  "src/components/brand/DuckLoader.tsx": "brain cells of duck-80.txt",
};

function* sources(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* sources(p);
    else if (/\.(tsx?|mjs)$/.test(name)) yield p;
  }
}

const GRID_ROW = /(["'`])([#.]{3,})\1/g;
const SVG = /<svg[\s>]/;

const bad = [];
for (const file of sources(SRC)) {
  const rel = relative(ROOT, file);
  const test = /\.test\.tsx?$/.test(rel);
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (!test) {
        for (const m of line.matchAll(GRID_ROW)) {
          if (m[2].includes("#") && m[2].includes(".")) {
            bad.push(`${rel}:${i + 1}  grid in code ${m[0]}: move it to a .txt`);
          }
        }
      }
      if (!test && rel.endsWith(".tsx") && SVG.test(line) && !(rel in SVG_ALLOWED)) {
        bad.push(`${rel}:${i + 1}  hand-written <svg>: draw it as a .txt, shown by PixelIcon`);
      }
    });
}

if (bad.length > 0) {
  console.error("Pixel icons outside a .txt grid:\n");
  for (const b of bad) console.error(`  ${b}`);
  process.exit(1);
}

console.log("icons: ok");
