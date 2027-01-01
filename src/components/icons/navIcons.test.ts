import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
// The design system's pure module, not its entry point (which loads fonts).
import { type Grid, parseGrid, toRows } from "../../ds/components/icons/grid";

// The grids navIcons.tsx imports (nav/*.txt, compiled by `?pixel`): read from
// disk, Vite's imports do not run under node:test.
const gridsOf = (folder: string) => {
  const dir = join(import.meta.dirname, folder);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".txt"))
    .map((f): [string, Grid] => {
      const r = parseGrid(readFileSync(join(dir, f), "utf8"));
      if (!r.ok) throw new Error(`${f}: ${r.error}`);
      return [f, r.grid];
    });
};
const NAV = gridsOf("nav");
// The app's action icons (actionIcons.ts), under the same rules.
const GRIDS = [...NAV, ...gridsOf("actions")];

test("ten navigation grids, every grid 16 x 16", () => {
  assert.equal(NAV.length, 10);
  for (const [name, g] of GRIDS) {
    assert.equal(g.w, 16, name);
    assert.equal(g.h, 16, name);
  }
});

test("the emblems are on the 46 x 46 grid of the duck", () => {
  for (const [name, g] of gridsOf("emblems")) assert.deepEqual([g.w, g.h], [46, 46], name);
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
