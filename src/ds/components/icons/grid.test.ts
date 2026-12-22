import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  cellAt,
  compileCursor,
  compileIcon,
  fromIconJson,
  fromRows,
  gridPath,
  gridText,
  gridToText,
  INK,
  iconJsonIssues,
  PAPER,
  parseCursor,
  parseGrid,
  placeGrid,
  rowsIssues,
  toIconJson,
  toRows,
} from "./grid";
import { ICON_NAMES } from "./iconNames";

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
    const def = compileIcon(text);
    assert.ok(def.d.length > 0, `${f}: something lit`);
  }
});

test("the eight cursors are 16 x 16 grids of ink and paper, hotspot inside", () => {
  const files = txt("cursors");
  assert.equal(files.length, 8);
  for (const f of files) {
    const { grid, hotspot } = parseCursor(read("cursors", f));
    assert.equal(grid.w, 16, f);
    assert.equal(grid.h, 16, f);
    assert.ok(grid.cells.includes(INK) && grid.cells.includes(PAPER), f);
    assert.ok(hotspot[0] < 16 && hotspot[1] < 16, f);
    const def = compileCursor(read("cursors", f));
    assert.ok(def.ink.length > 0 && def.paper.length > 0, f);
  }
});

test("a cursor without hotspot, or with a stray character, is refused", () => {
  assert.throws(() => parseCursor("#.\n.#\n"), /hotspot/);
  assert.throws(() => parseCursor("hotspot 0 0\n#x\n.#\n"), /only/);
  assert.throws(() => parseCursor("hotspot 2 0\n#.\n.#\n"), /hotspot/);
});

test("an icon holds neither paper nor a header line", () => {
  assert.throws(() => compileIcon("#o\n.#\n"), /only “#” and “.”/);
  assert.throws(() => compileIcon("hotspot 0 0\n#.\n.#\n"), /header/);
});

test("a header line counts only before the rows", () => {
  assert.deepEqual(gridText("# a comment\nhotspot 1 2\n#.\n.#\n"), {
    rows: ["#.", ".#"],
    header: { hotspot: ["1", "2"] },
  });
});

test("a stray word or a first row of paper is a row, not a header", () => {
  assert.deepEqual(gridText("hello\n"), { rows: ["hello"], header: {} });
  const { grid } = parseCursor("hotspot 0 1\nooo\no#o\n");
  assert.deepEqual(toRows(grid), ["ooo", "o#o"]);
});

test("text, grid and text again: the same rows, three values", () => {
  const rows = ["#o.", ".#o"];
  const g = fromRows(rows);
  assert.equal(cellAt(g, 1, 0), PAPER);
  assert.equal(cellAt(g, 9, 9), 0);
  assert.deepEqual(toRows(g), rows);
  assert.equal(gridToText(g), "#o.\n.#o\n");
});

test("the faults of rows, worded for the person who drew them", () => {
  assert.deepEqual(rowsIssues([]), ["The grid is empty."]);
  assert.match(rowsIssues(["##", "#"])[0] ?? "", /Row 2 has 1 cells/);
  assert.match(rowsIssues(["##", "#x"])[0] ?? "", /Row 2, column 2/);
  assert.match(rowsIssues(["#".repeat(129)])[0] ?? "", /129 × 1/);
  assert.deepEqual(rowsIssues(["#o"], { paper: true }), []);
  const r = parseGrid("\r\n  #.  \r\n.#\n\n");
  assert.ok(r.ok && r.grid.w === 2 && r.grid.h === 2);
});

test("one path per value, a rectangle per run", () => {
  const g = fromRows(["##.o", "o###"]);
  assert.equal(gridPath(g), "M0 0h2v1h-2zM1 1h3v1h-3z");
  assert.equal(gridPath(g, PAPER), "M3 0h1v1h-1zM0 1h1v1h-1z");
});

test("placeGrid pastes and crops, keeping every value", () => {
  const g = fromRows(["#o", ".#"]);
  assert.deepEqual(toRows(placeGrid(g, 3, 3, 1, 1)), ["...", ".#o", "..#"]);
  assert.deepEqual(toRows(placeGrid(g, 1, 1, -1, 0)), ["o"]);
});

test("the stored icon: rows in JSON, checked, back to the same grid", () => {
  const g = fromRows(["#.", ".#"]);
  const j = toIconJson(g);
  assert.deepEqual(j, { w: 2, h: 2, rows: ["#.", ".#"] });
  const back = fromIconJson(j);
  assert.ok(back.ok && toRows(back.grid).join() === "#.,.#");
  assert.ok(!fromIconJson({ w: 3, h: 1, rows: ["##"] }).ok);
  assert.deepEqual(iconJsonIssues(j), []);
  assert.equal(iconJsonIssues({ w: 0, h: 1, rows: ["x"] }).length, 3);
});
