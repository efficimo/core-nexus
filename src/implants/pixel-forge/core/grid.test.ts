import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readDuck } from "../../../components/brand/duckGrid";
// The design system's pure module, not its entry point (which loads fonts).
import { gridPath } from "../../../ds/components/icons/grid";
import { AVATAR, avatarReport, cellRadius, gen80Line } from "./avatar";
import { canEdit, clearLayer, createDoc, flatten, withLayer } from "./doc";
import { templateText } from "./fixtures";
import {
  createGrid,
  type Grid,
  getCell,
  litCount,
  placeGrid,
  resizeGrid,
  sameGrid,
  setCells,
  toRows,
} from "./grid";
import { commit, createHistory, HISTORY_LIMIT, redo, replace, undo } from "./history";
import { bresenham, floodFill, floodRegion, rectCells } from "./ops";
import { fromIconJson, parseTxt, readGrid, toIconJson, toTxt } from "./txt";

function load(name: "duck-80" | "duck-24"): Grid {
  const r = parseTxt(templateText(name));
  if (!r.ok) throw new Error(r.error);
  return r.grid;
}

const DUCK = load("duck-80");

/** The cells of `g` inside a rectangle, as a new grid. */
function crop(g: Grid, x: number, y: number, w: number, h: number): Grid {
  return placeGrid(g, w, h, -x, -y);
}

describe(".txt", () => {
  test("duck-80 and duck-24 read at their size", () => {
    assert.equal(DUCK.w, 80);
    assert.equal(DUCK.h, 80);
    const d24 = load("duck-24");
    assert.equal(d24.w, 24);
    assert.equal(d24.h, 24);
  });

  test("export gives back the source, byte for byte", () => {
    assert.equal(toTxt(DUCK), templateText("duck-80"));
    assert.equal(toTxt(load("duck-24")), templateText("duck-24"));
  });

  test("CRLF, blank lines and edge spaces are tolerated", () => {
    const r = parseTxt("\r\n #.# \r\n\r\n.#.\r\n");
    assert.ok(r.ok);
    assert.deepEqual(toRows(r.grid), ["#.#", ".#."]);
  });

  test("faulty grids are refused with the place of the fault", () => {
    const empty = parseTxt("\n\n");
    assert.ok(!empty.ok && /empty/.test(empty.error));
    const ragged = parseTxt("##\n#\n");
    assert.ok(!ragged.ok && /Row 2 has 1 cells/.test(ragged.error));
    const bad = parseTxt("#.\n#x\n");
    assert.ok(!bad.ok && /Row 2, column 2/.test(bad.error));
    const big = parseTxt(`${"#".repeat(129)}\n`);
    assert.ok(!big.ok && /129 × 1/.test(big.error));
  });

  test("an import reads a .txt or a JSON icon, and says what is wrong", () => {
    const rows = [".#", "#."];
    for (const text of ["\n.#\n#.\n", ` ${JSON.stringify({ w: 2, h: 2, rows })}`]) {
      const r = readGrid(text);
      assert.ok(r.ok);
      assert.deepEqual(toRows(r.grid), rows);
    }
    const error = (text: string) => {
      const r = readGrid(text);
      return r.ok ? "" : r.error;
    };
    assert.match(error("{"), /not valid JSON/);
    assert.match(error('{"rows":[1]}'), /no rows/);
    assert.match(error("hello"), /only “#” and “.”/);
    assert.match(error("hotspot 0 0\n#.\n.#\n"), /for a cursor/);
  });

  test("the stored JSON icon round-trips", () => {
    const json = toIconJson(DUCK);
    assert.equal(json.rows.length, 80);
    const back = fromIconJson(json);
    assert.ok(back.ok && sameGrid(back.grid, DUCK));
    assert.ok(!fromIconJson({ w: 3, h: 1, rows: ["##"] }).ok);
  });

  test("the duck of duck-80, cropped at the anchor, is the app's duck (duckGrid)", () => {
    const duck46 = crop(DUCK, AVATAR.anchor, AVATAR.anchor, 46, 46);
    assert.equal(gridPath(duck46), readDuck(templateText("duck-80")).duck.d);
    // Nothing lit outside the anchor frame.
    assert.equal(litCount(duck46), litCount(DUCK));
  });
});

describe("avatar checks (gen-80.py)", () => {
  test("the bare duck: 230 pixels, radius 26.24, ring 0", () => {
    const r = avatarReport(DUCK);
    assert.equal(r.lit, 230);
    assert.equal(r.rmax.toFixed(2), "26.24");
    assert.equal(r.ringUsed.toFixed(1), "0.0");
    assert.deepEqual(r.outside, []);
    assert.equal(r.ringAvailable.toFixed(2), "11.76");
    assert.equal(
      gen80Line("duck-80", r),
      "duck-80 : 230 pixels allumés, rayon max 26.24, anneau utilisé 0.0",
    );
  });

  test("a cell is measured from its centre against radius 38", () => {
    // (77, 39): √(37.5² + 0.5²) ≈ 37.503, inside; (78, 39): 38.5, outside.
    assert.ok(cellRadius(77, 39) <= 38);
    assert.ok(cellRadius(78, 39) > 38);
    const g = setCells(
      DUCK,
      [
        [77, 39],
        [78, 39],
        [0, 0],
      ],
      1,
    );
    const r = avatarReport(g);
    assert.deepEqual(r.outside, [
      [0, 0],
      [78, 39],
    ]);
    assert.equal(r.lit, 233);
    assert.equal(r.rmax, cellRadius(0, 0));
  });

  test("an empty grid reports 0", () => {
    const r = avatarReport(createGrid(80, 80));
    assert.equal(r.lit, 0);
    assert.equal(r.rmax, 0);
    assert.equal(r.ringUsed, 0);
  });
});

describe("Bresenham", () => {
  test("a known shallow line", () => {
    assert.deepEqual(bresenham(0, 0, 5, 2), [
      [0, 0],
      [1, 0],
      [2, 1],
      [3, 1],
      [4, 2],
      [5, 2],
    ]);
  });

  test("one cell per step, both ends, no L-shaped corner, in every octant", () => {
    const ends = [
      [7, 3],
      [3, 7],
      [-3, 7],
      [-7, 3],
      [-7, -3],
      [-3, -7],
      [3, -7],
      [7, -3],
      [6, 0],
      [0, -6],
      [5, 5],
      [0, 0],
    ] as const;
    for (const [ex, ey] of ends) {
      const pts = bresenham(10, 10, 10 + ex, 10 + ey);
      assert.deepEqual(pts[0], [10, 10]);
      assert.deepEqual(pts.at(-1), [10 + ex, 10 + ey]);
      assert.equal(pts.length, Math.max(Math.abs(ex), Math.abs(ey)) + 1);
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1] as readonly [number, number];
        const [bx, by] = pts[i] as readonly [number, number];
        assert.ok(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) === 1);
      }
      for (let i = 2; i < pts.length; i++) {
        const [ax, ay] = pts[i - 2] as readonly [number, number];
        const [cx, cy] = pts[i] as readonly [number, number];
        assert.ok(Math.max(Math.abs(cx - ax), Math.abs(cy - ay)) === 2, "no doubled corner");
      }
    }
  });
});

describe("rectangle", () => {
  test("outline and filled, corners in any order", () => {
    assert.equal(rectCells(2, 3, 6, 5).length, 2 * 5 + 2 * 3 - 4);
    assert.equal(rectCells(6, 5, 2, 3, true).length, 15);
    assert.deepEqual(
      new Set(rectCells(6, 5, 2, 3).map(String)),
      new Set(rectCells(2, 3, 6, 5).map(String)),
    );
    assert.deepEqual(rectCells(4, 4, 4, 4), [[4, 4]]);
  });
});

describe("flood fill (4 neighbours)", () => {
  test("the duck's outline is closed: outside and inside never meet", () => {
    const outside = floodRegion(DUCK, 0, 0);
    const inside = floodRegion(DUCK, AVATAR.center, AVATAR.center);
    const out = new Set(outside.map(String));
    assert.ok(!out.has(`${AVATAR.center},${AVATAR.center}`));
    for (const p of inside) assert.ok(!out.has(String(p)));
    const filled = floodFill(DUCK, 0, 0, 1);
    assert.equal(litCount(filled), 230 + outside.length);
    assert.ok(80 * 80 - litCount(filled) >= inside.length);
  });

  test("a diagonal line is a wall", () => {
    const r = parseTxt("#..\n.#.\n..#\n");
    assert.ok(r.ok);
    const region = floodRegion(r.grid, 2, 0);
    assert.deepEqual(new Set(region.map(String)), new Set(["2,0", "1,0", "2,1"]));
  });

  test("filling a cell with its own value changes nothing", () => {
    assert.equal(floodFill(DUCK, 0, 0, 0), DUCK);
    assert.deepEqual(floodRegion(DUCK, -1, 0), []);
  });

  test("mirror fills the reflected region too", () => {
    // A wall in column 2 splits the grid into two regions of 6 cells.
    const r = parseTxt("..#..\n..#..\n..#..\n");
    assert.ok(r.ok);
    assert.equal(litCount(floodFill(r.grid, 0, 1, 1)), 9);
    assert.equal(litCount(floodFill(r.grid, 0, 1, 1, true)), 15);
  });
});

describe("cells", () => {
  test("mirror sets the reflection; a no-op keeps the same grid", () => {
    const g = setCells(createGrid(16, 16), [[2, 5]], 1, true);
    assert.equal(getCell(g, 2, 5), 1);
    assert.equal(getCell(g, 13, 5), 1);
    assert.equal(setCells(g, [[2, 5]], 1), g);
    assert.equal(
      setCells(
        g,
        [
          [-1, 0],
          [16, 0],
        ] as const,
        1,
      ),
      g,
    );
  });

  test("resize keeps the drawing centred", () => {
    const d24 = load("duck-24");
    const big = resizeGrid(d24, 32, 32);
    assert.equal(litCount(big), litCount(d24));
    assert.ok(sameGrid(resizeGrid(big, 24, 24), d24));
  });
});

describe("layers", () => {
  test("the base is locked with a model, and refuses edits until unlocked", () => {
    const doc = createDoc(80, 80, DUCK);
    assert.equal(doc.baseLocked, true);
    assert.equal(canEdit(doc, "base"), false);
    const erased = setCells(doc.base, [[30, 17]], 0);
    assert.equal(withLayer(doc, "base", erased), doc);
    const open = withLayer({ ...doc, baseLocked: false }, "base", erased);
    assert.equal(getCell(open.base, 30, 17), 0);
  });

  test("flattening is the union of the layers, in one layer", () => {
    const doc = createDoc(80, 80, DUCK);
    // One cell over the duck's outline, one in the ring.
    const acc = setCells(
      doc.accessory,
      [
        [30, 17],
        [40, 5],
      ],
      1,
    );
    const flat = flatten(withLayer(doc, "accessory", acc));
    assert.equal(getCell(DUCK, 30, 17), 1);
    assert.equal(litCount(flat), 231);
    assert.equal(getCell(flat, 40, 5), 1);
    // The layers are untouched.
    assert.equal(litCount(doc.base), 230);
  });

  test("clearing empties the active layer only, size and lock kept", () => {
    const doc = createDoc(80, 80, DUCK);
    const drawn = withLayer(doc, "accessory", setCells(doc.accessory, [[40, 5]], 1));
    const cleared = clearLayer(drawn, "accessory");
    assert.equal(litCount(cleared.accessory), 0);
    assert.equal(cleared.base, drawn.base);
    assert.equal(cleared.baseLocked, true);
    assert.deepEqual([cleared.accessory.w, cleared.accessory.h], [80, 80]);
    // Nothing to clear: the same document, which the button reads as disabled.
    assert.equal(clearLayer(cleared, "accessory"), cleared);
    // A locked base is never cleared; unlocked, it is.
    assert.equal(clearLayer(drawn, "base"), drawn);
    const open = clearLayer({ ...drawn, baseLocked: false }, "base");
    assert.equal(litCount(open.base), 0);
    assert.equal(litCount(open.accessory), 1);
  });

  test("a blank document has an unlocked, empty base", () => {
    const doc = createDoc(16, 16);
    assert.equal(doc.baseLocked, false);
    assert.equal(litCount(flatten(doc)), 0);
  });
});

describe("history", () => {
  test("undo, redo, and a new step drops the redo branch", () => {
    let h = createHistory(0);
    h = commit(h, 1);
    h = commit(h, 2);
    h = undo(h);
    assert.equal(h.present, 1);
    h = redo(h);
    assert.equal(h.present, 2);
    h = undo(h);
    h = commit(h, 5);
    assert.equal(h.future.length, 0);
    assert.deepEqual(h.past, [0, 1]);
    assert.equal(undo(createHistory(0)).present, 0);
  });

  test("a stroke is one step: commit, then replace", () => {
    let h = createHistory("a");
    h = commit(h, "b");
    h = replace(h, "bb");
    h = replace(h, "bbb");
    assert.equal(undo(h).present, "a");
  });

  test("at least 100 steps are kept, the oldest dropped beyond the limit", () => {
    assert.ok(HISTORY_LIMIT >= 100);
    let h = createHistory(0);
    for (let i = 1; i <= HISTORY_LIMIT + 50; i++) h = commit(h, i);
    assert.equal(h.past.length, HISTORY_LIMIT);
    for (let i = 0; i < HISTORY_LIMIT; i++) h = undo(h);
    assert.equal(h.present, 50);
    assert.equal(undo(h).present, 50);
  });
});
