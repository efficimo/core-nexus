import assert from "node:assert/strict";
import { test } from "node:test";
import * as nav from "./navIcons";
import { type PixelIconDef, pixelIconIssues } from "./pixelIcon";

const GRIDS = Object.entries(nav).filter(([k]) => k.startsWith("NAV_")) as [string, PixelIconDef][];

test("nine navigation grids, 16 x 16, valid", () => {
  assert.equal(GRIDS.length, 9);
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
