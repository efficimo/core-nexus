import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { AVATAR } from "./avatar";
import { createDoc, flatten } from "./doc";
import { parseDraft, serializeDraft } from "./draft";
import { templateText } from "./fixtures";
import { getCell, litCount, sameGrid } from "./grid";
import { floodRegion } from "./ops";
import { applyStroke, type Stroke } from "./tools";
import { parseTxt } from "./txt";

const r = parseTxt(templateText("duck-80"));
if (!r.ok) throw new Error(r.error);
const DUCK = r.grid;

const stroke = (over: Partial<Stroke>): Stroke => ({
  tool: "pencil",
  layer: "accessory",
  value: 1,
  mirror: false,
  ...over,
});

describe("applyStroke", () => {
  test("the locked base is left alone; the accessory takes the paint", () => {
    const doc = createDoc(80, 80, DUCK);
    assert.equal(applyStroke(doc, stroke({ layer: "base" }), [0, 0], [5, 0]), doc);
    const next = applyStroke(doc, stroke({}), [0, 0], [5, 0]);
    assert.equal(litCount(next.accessory), 6);
    assert.equal(next.base, doc.base);
  });

  test("the eraser clears, whatever the value", () => {
    const doc = applyStroke(createDoc(16, 16), stroke({ layer: "base" }), [0, 3], [15, 3]);
    const erased = applyStroke(doc, stroke({ layer: "base", tool: "eraser" }), [4, 3], [6, 3]);
    assert.equal(litCount(erased.base), 13);
  });

  test("a fill on the accessory stops on the base's outline", () => {
    const doc = createDoc(80, 80, DUCK);
    const inside = floodRegion(DUCK, AVATAR.center, AVATAR.center);
    const next = applyStroke(
      doc,
      stroke({ tool: "fill" }),
      [AVATAR.center, AVATAR.center],
      [AVATAR.center, AVATAR.center],
    );
    assert.equal(litCount(next.accessory), inside.length);
    assert.equal(getCell(next.accessory, 0, 0), 0);
  });

  test("rectangle and mirror", () => {
    const doc = applyStroke(
      createDoc(16, 16),
      stroke({ layer: "base", tool: "rect", mirror: true }),
      [1, 1],
      [3, 3],
    );
    assert.equal(litCount(doc.base), 16);
    assert.equal(getCell(doc.base, 14, 1), 1);
  });
});

describe("draft", () => {
  test("round-trips both layers, the lock, the format and the name", () => {
    const doc = applyStroke(createDoc(80, 80, DUCK), stroke({}), [40, 2], [44, 2]);
    const back = parseDraft(
      serializeDraft({ doc, format: "80", layer: "accessory", name: "duck-80-hat" }),
    );
    assert.ok(back);
    assert.ok(sameGrid(back.doc.base, doc.base));
    assert.ok(sameGrid(back.doc.accessory, doc.accessory));
    assert.equal(back.doc.baseLocked, true);
    assert.equal(back.name, "duck-80-hat");
    assert.equal(litCount(flatten(back.doc)), 235);
  });

  test("a removed format (k9s, voxel) falls back to the format of the grid's size", () => {
    const stored = (format: string, w: number) => {
      const rows = Array.from({ length: w }, () => ".".repeat(w));
      const layer = { w, h: w, rows };
      return JSON.stringify({
        v: 1,
        name: "",
        format,
        layer: "base",
        base: layer,
        accessory: layer,
      });
    };
    assert.equal(parseDraft(stored("k9s", 24))?.format, "24");
    assert.equal(parseDraft(stored("vox", 80))?.format, "80");
    assert.equal(parseDraft(stored("voxel", 20))?.format, "free");
  });

  test("a format of another size than the grid falls back to the grid's", () => {
    const doc = createDoc(24, 24);
    const read = (d: typeof doc, format: "80" | "free" | "24") =>
      parseDraft(serializeDraft({ doc: d, format, layer: "base", name: "" }))?.format;
    assert.equal(read(doc, "80"), "24");
    assert.equal(read(doc, "24"), "24");
    // The free format takes any size, a preset's too.
    assert.equal(read(doc, "free"), "free");
    assert.equal(read(createDoc(24, 30), "24"), "free");
  });

  test("garbage reads as no draft", () => {
    assert.equal(parseDraft(null), null);
    assert.equal(parseDraft("{"), null);
    assert.equal(
      parseDraft(
        '{"v":1,"base":{"w":2,"h":1,"rows":["#"]},"accessory":{"w":2,"h":1,"rows":[".."]}}',
      ),
      null,
    );
  });
});
