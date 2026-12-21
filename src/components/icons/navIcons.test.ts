import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
// The design system's pure module, not its entry point (which loads fonts).
import { type Grid, parseGrid, toRows } from "../../ds/components/icons/grid";

// The grids navIcons.tsx imports (nav/*.txt, compiled by `?pixel`): read from
// disk, Vite's imports do not run under node:test.
const DIR = join(import.meta.dirname, "nav");
const GRIDS = readdirSync(DIR)
  .filter((f) => f.endsWith(".txt"))
  .map((f): [string, Grid] => {
    const r = parseGrid(readFileSync(join(DIR, f), "utf8"));
    if (!r.ok) throw new Error(`${f}: ${r.error}`);
    return [f, r.grid];
  });

test("nine navigation grids, 16 x 16", () => {
  assert.equal(GRIDS.length, 9);
  for (const [name, g] of GRIDS) {
    assert.equal(g.w, 16, name);
    assert.equal(g.h, 16, name);
  }
});

test("a one-cell margin stays empty", () => {
  for (const [name, g] of GRIDS) {
    const rows = toRows(g);
    assert.equal(rows[0], ".".repeat(16), `${name} top`);
    assert.equal(rows[15], ".".repeat(16), `${name} bottom`);
    for (const r of rows) {
      assert.equal(r[0], ".", `${name} left`);
      assert.equal(r[15], ".", `${name} right`);
    }
  }
});

test("no two icons are alike", () => {
  const seen = new Set(GRIDS.map(([, g]) => toRows(g).join("")));
  assert.equal(seen.size, GRIDS.length);
});
