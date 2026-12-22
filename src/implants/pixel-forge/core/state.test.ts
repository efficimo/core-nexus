import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Start } from "../templates";
import { createDoc } from "./doc";
import { createGrid, getCell, setCells } from "./grid";
import { type ForgeAction, type ForgeState, reducer, startState } from "./state";

/** A model of 80, locked, drawn on through the accessory, as the duck. */
const model: Start = {
  doc: createDoc(80, 80, setCells(createGrid(80, 80), [[40, 40]], 1)),
  format: "80",
  layer: "accessory",
  name: "duck",
};
const imported: Start = {
  doc: createDoc(24, 24),
  format: "24",
  layer: "base",
  name: "pasted",
};

const run = (s: ForgeState, ...actions: ForgeAction[]) => actions.reduce(reducer, s);
const now = (s: ForgeState) => s.history.present;
const steps = (s: ForgeState) => s.history.past.length;
/** A dot at (x, 0) on the active layer. */
const dot = (s: ForgeState, x: number): ForgeAction => {
  const { doc, layer } = now(s);
  return {
    type: "draw",
    doc: { ...doc, [layer]: setCells(doc[layer], [[x, 0]], 1) },
    step: "commit",
  };
};

describe("forge reducer", () => {
  test("undoing a resize gives the size and its format back, redoing too", () => {
    const s = run(startState(model), { type: "resize", format: "24", w: 24, h: 24 });
    assert.equal(now(s).doc.base.w, 24);
    const back = run(s, { type: "undo" });
    assert.equal(now(back).doc, model.doc);
    assert.equal(now(back).format, "80");
    assert.equal(now(run(back, { type: "redo" })).format, "24");
  });

  test("undoing an import gives the lock, the layer, the format and the name back", () => {
    const s = run(startState(model), { type: "start", start: imported });
    assert.equal(now(s).layer, "base");
    const back = run(s, { type: "undo" });
    const { doc, layer, format, name } = now(back);
    assert.deepEqual({ layer, format, name }, { layer: "accessory", format: "80", name: "duck" });
    assert.equal(doc.baseLocked, true);
    const again = now(run(back, { type: "redo" }));
    assert.equal(again.layer, "base");
    assert.equal(again.name, "pasted");
  });

  test("undoing a stroke leaves the current layer and name alone", () => {
    let s = startState(model);
    s = run(s, dot(s, 1), { type: "layer", layer: "base" }, { type: "name", name: "hat" });
    s = run(s, { type: "undo" });
    assert.equal(getCell(now(s).doc.accessory, 1, 0), 0);
    assert.equal(now(s).layer, "base");
    assert.equal(now(s).name, "hat");
    // Neither the layer nor the name drops the redo branch.
    s = run(s, { type: "layer", layer: "accessory" }, { type: "redo" });
    assert.equal(getCell(now(s).doc.accessory, 1, 0), 1);
  });

  test("the active format again is no step; the free format of the same size neither", () => {
    const s = startState(model);
    assert.equal(run(s, { type: "resize", format: "80", w: 80, h: 80 }), s);
    const free = run(s, { type: "resize", format: "free", w: 80, h: 80 });
    assert.equal(now(free).format, "free");
    assert.equal(steps(free), 0);
  });

  test("a drag is one step; an unchanged document none", () => {
    const s = startState(model);
    const first = run(s, dot(s, 1));
    const drag = run(first, { ...dot(first, 2), step: "replace" } as ForgeAction);
    assert.equal(steps(drag), 1);
    assert.equal(getCell(now(drag).doc.accessory, 2, 0), 1);
    assert.equal(run(drag, { type: "draw", doc: now(drag).doc, step: "commit" }), drag);
  });

  test("undo and redo at the ends change nothing", () => {
    const s = startState(model);
    assert.deepEqual(run(s, { type: "undo" }, { type: "redo" }), s);
  });
});
