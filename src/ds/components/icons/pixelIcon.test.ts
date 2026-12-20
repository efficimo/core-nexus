import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ICON_NAMES } from "./iconNames";
import { gridText, pixelCursor, pixelIconIssues, pixelIconText } from "./pixelIcon";

const ASSETS = join(import.meta.dirname, "..", "..", "assets");
const read = (dir: string, f: string) => readFileSync(join(ASSETS, dir, f), "utf8");
const txt = (dir: string) => readdirSync(join(ASSETS, dir)).filter((f) => f.endsWith(".txt"));

test("every .txt of assets/icons is named in ICON_NAMES, and the reverse", () => {
  assert.deepEqual(
    txt("icons")
      .map((f) => f.slice(0, -4))
      .sort(),
    [...ICON_NAMES].sort(),
  );
});

test("the icons are plain grids, Pixel Forge opens them as they are", () => {
  for (const f of txt("icons")) {
    const text = read("icons", f);
    assert.deepEqual(gridText(text).header, {}, f);
    assert.ok(!/^# /m.test(text), `${f}: no comment line`);
    assert.deepEqual(pixelIconIssues(pixelIconText(text)), [], f);
  }
});

test("the eight cursors read as two 16 x 16 layers and a hotspot inside", () => {
  const files = txt("cursors");
  assert.equal(files.length, 8);
  for (const f of files) {
    const c = pixelCursor(read("cursors", f));
    assert.equal(c.ink.w, 16, f);
    assert.equal(c.ink.h, 16, f);
    // Ink and paper never share a cell.
    c.ink.rows.forEach((r, y) => {
      for (let x = 0; x < 16; x++) assert.ok(!(r[x] === "#" && c.paper.rows[y]?.[x] === "#"), f);
    });
  }
});

test("a cursor without hotspot, or with a stray character, is refused", () => {
  assert.throws(() => pixelCursor("#.\n.#\n"), /hotspot/);
  assert.throws(() => pixelCursor("hotspot 0 0\n#x\n.#\n"), /only/);
  assert.throws(() => pixelCursor("hotspot 2 0\n#.\n.#\n"), /hotspot/);
});

test("a header line counts only before the rows", () => {
  assert.deepEqual(gridText("# a comment\nhotspot 1 2\n#.\n.#\n"), {
    rows: ["#.", ".#"],
    header: { hotspot: ["1", "2"] },
  });
});
