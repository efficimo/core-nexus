#!/usr/bin/env node
/**
 * Storybook roots: the design system and the application stay apart.
 * - a story file under src/ds has a title starting with "Design System/";
 * - a story file anywhere else in src has one starting with "Core Nexus/";
 * - every story file sets its title (no auto-title, which would put it
 *   outside both roots);
 * - no title level starts with a number: the order is not in the titles;
 * - a DS title (its component, right after "Design System/") is listed in
 *   .storybook/ds-order.json, the pyramid order of the sidebar, so that
 *   list stays complete.
 * Exits 1 with the list of offending files. Run by `npm run check`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const DS = join(SRC, "ds") + sep;
const DS_ROOT = "Design System/";
const APP_ROOT = "Core Nexus/";
const DS_ORDER = new Set(JSON.parse(readFileSync(join(ROOT, ".storybook/ds-order.json"), "utf8")));

function* stories(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* stories(p);
    else if (/\.stories\.[jt]sx?$/.test(name)) yield p;
  }
}

const errors = [];
for (const file of stories(SRC)) {
  const rel = relative(ROOT, file);
  // The meta title: the first `title:` of the file (the default export).
  const title = readFileSync(file, "utf8").match(/^\s*title:\s*["'`]([^"'`]+)["'`]/m)?.[1];
  const want = file.startsWith(DS) ? DS_ROOT : APP_ROOT;
  if (!title) errors.push(`${rel}: no title (expected "${want}…")`);
  else if (!title.startsWith(want)) errors.push(`${rel}: title "${title}" must start with "${want}"`);
  else if (title.split("/").some((level) => /^\d/.test(level.trim()))) {
    errors.push(`${rel}: title "${title}" has a numbered level: order it in .storybook/ds-order.json`);
  } else if (want === DS_ROOT) {
    const component = title.slice(DS_ROOT.length).split("/")[0];
    if (!DS_ORDER.has(component)) {
      errors.push(`${rel}: "${component}" is missing from .storybook/ds-order.json`);
    }
  }
}

if (errors.length) {
  console.error(`story titles: ${errors.length} error(s)`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log("story titles: ok");
