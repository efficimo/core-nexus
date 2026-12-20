import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
// The design system's pure module, not its entry point (which loads fonts).
import {
  type PixelIconDef,
  pixelIconIssues,
  pixelIconText,
} from "../../ds/components/icons/pixelIcon";

// The grids as navIcons.tsx loads them (nav/*.txt, through pixelIconText):
// read from disk, Vite's ?raw imports do not run under node:test.
const DIR = join(import.meta.dirname, "nav");
const GRIDS = readdirSync(DIR)
  .filter((f) => f.endsWith(".txt"))
  .map((f) => [f, pixelIconText(readFileSync(join(DIR, f), "utf8"))] as [string, PixelIconDef]);

test("eight navigation grids, 16 x 16, valid", () => {
  assert.equal(GRIDS.length, 8);
  for (const [name, def] of GRIDS) {
    assert.deepEqual(pixelIconIssues(def), [], name);
    assert.equal(def.w, 16, name);
    assert.equal(def.h, 16, name);
  }
});

test("a one-cell margin stays empty", () => {
  for (const [name, { rows }] of GRIDS) {
    assert.equal(rows[0], ".".repeat(16), `${name} top`);
    assert.equal(rows[15], ".".repeat(16), `${name} bottom`);
    for (const r of rows) {
      assert.equal(r[0], ".", `${name} left`);
      assert.equal(r[15], ".", `${name} right`);
    }
  }
});

test("no two icons are alike", () => {
  const seen = new Set(GRIDS.map(([, d]) => d.rows.join("")));
  assert.equal(seen.size, GRIDS.length);
});
