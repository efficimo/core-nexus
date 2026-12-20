#!/usr/bin/env node
/**
 * Design-system boundary: nothing in src/ds may reach outside src/ds.
 * - relative imports (and CSS @import / url(), import.meta.glob) must
 *   resolve inside src/ds;
 * - no application alias (@core-nexus/…);
 * - no router: @tanstack/react-router and @tanstack/router-* are refused
 *   (a component takes the app's link through `asChild`).
 * Packages are allowed otherwise (react, react-dom, @fontsource/…).
 * Exits 1 with the list of offending lines. Run by `npm run check`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DS = join(ROOT, "src", "ds");
const FORBIDDEN = [/^@core-nexus(\/|$)/, /^@tanstack\/react-router(\/|$)/, /^@tanstack\/router-/];

const SPEC = [
  /\bimport\s+(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/g,
  /\bexport\s+[^"';]*?\sfrom\s+["']([^"']+)["']/g,
  /\bimport\(\s*["']([^"']+)["']\s*\)/g,
  /\bimport\.meta\.glob\(\s*["']([^"']+)["']/g,
  /@import\s+["']([^"']+)["']/g,
  /\burl\(\s*["']?([^"')]+)["']?\s*\)/g,
];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(tsx?|mjs|css)$/.test(name)) yield p;
  }
}

const errors = [];
for (const file of files(DS)) {
  const src = readFileSync(file, "utf8");
  for (const re of SPEC) {
    for (const m of src.matchAll(re)) {
      const spec = m[1];
      if (spec.startsWith("data:") || spec.startsWith("#") || /^https?:/.test(spec)) {
        if (/^https?:/.test(spec)) errors.push([file, src, m.index, `${spec}: no remote resource`]);
        continue;
      }
      if (spec.startsWith(".")) {
        const target = resolve(dirname(file), spec);
        if (target !== DS && !target.startsWith(DS + sep)) {
          errors.push([file, src, m.index, `${spec}: leaves src/ds`]);
        }
      } else if (FORBIDDEN.some((f) => f.test(spec))) {
        errors.push([file, src, m.index, `${spec}: not allowed in src/ds`]);
      }
    }
  }
}

if (errors.length) {
  for (const [file, src, index, msg] of errors) {
    const line = src.slice(0, index).split("\n").length;
    console.error(`${relative(ROOT, file)}:${line}  ${msg}`);
  }
  console.error(`\nds boundary: ${errors.length} violation(s).`);
  process.exit(1);
}
console.log("ds boundary: ok");
