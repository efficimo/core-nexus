#!/usr/bin/env node
/**
 * Text on a pattern (tokens.css, "Text on a pattern"): a text never sits
 * on a hatch, a dither or a palette fill, but on a solid band, `pband`,
 * whose padding is the one token --plabel-pad. This guard keeps that token
 * the only padding of a band: a class list holding `pband` and a
 * horizontal or vertical padding utility (px-*, py-*, pl-*, pr-*, pt-*,
 * pb-*) fails. A plain `p-*` stays allowed, for an icon on a band.
 * Exits 1 with the offending lines. Run by `npm run check`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");

function* sources(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* sources(p);
    else if (/\.tsx?$/.test(name)) yield p;
  }
}

// A string literal holding the band class and a side padding utility.
const BAND = /["'`][^"'`]*\bpband\b[^"'`]*["'`]/g;
const SIDE_PADDING = /(^|[\s"'`])p[xytrbl]-[\w.[\]-]+/;

const bad = [];
for (const file of sources(SRC)) {
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      for (const m of line.matchAll(BAND)) {
        if (SIDE_PADDING.test(m[0])) bad.push(`${relative(ROOT, file)}:${i + 1}  ${m[0]}`);
      }
    });
}

if (bad.length) {
  console.error(
    "text bands: `pband` takes its padding from --plabel-pad, not from a padding utility:",
  );
  for (const b of bad) console.error(`  ${b}`);
  process.exit(1);
}
console.log("text bands: ok");
