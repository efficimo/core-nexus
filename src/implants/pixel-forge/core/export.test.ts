import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  decodeVox,
  encodeVox,
  K9S_MAX_COLUMNS,
  toK9s,
  toPng,
  toSvg,
  toVoxModels,
  VOX_GREY,
  VOX_WHITE,
} from "./export";
import { templateText } from "./fixtures";
import { createGrid, type Grid, litCount } from "./grid";
import { decodePng } from "./png";
import { parseTxt } from "./txt";

function grid(text: string): Grid {
  const r = parseTxt(text);
  if (!r.ok) throw new Error(r.error);
  return r.grid;
}

const DUCK = grid(templateText("duck-80"));
const DUCK_24 = grid(templateText("duck-24"));

describe("SVG", () => {
  test("one rect per run, crisp edges, current colour, viewBox on the grid", () => {
    assert.equal(
      toSvg(grid("##.#\n....\n")),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 2" shape-rendering="crispEdges" fill="currentColor">\n' +
        '<rect x="0" y="0" width="2" height="1"/>\n<rect x="3" y="0" width="1" height="1"/>\n</svg>\n',
    );
  });
});

describe("PNG", () => {
  test("white on transparent, nearest-neighbour by a whole factor", async () => {
    const img = await decodePng(await toPng(grid("#.\n.#\n"), 3));
    assert.equal(img.width, 6);
    assert.equal(img.height, 6);
    const px = (x: number, y: number) => [
      ...img.data.subarray((y * 6 + x) * 4, (y * 6 + x) * 4 + 4),
    ];
    assert.deepEqual(px(0, 0), [255, 255, 255, 255]);
    assert.deepEqual(px(2, 2), [255, 255, 255, 255]);
    assert.deepEqual(px(3, 0), [0, 0, 0, 0]);
    assert.deepEqual(px(5, 5), [255, 255, 255, 255]);
  });

  test("on black: no transparency left, and every pixel pure", async () => {
    const img = await decodePng(await toPng(DUCK, 10, "black"));
    assert.equal(img.width, 800);
    let white = 0;
    for (let i = 0; i < img.data.length; i += 4) {
      const [r, g, b, a] = img.data.subarray(i, i + 4);
      assert.equal(a, 255);
      assert.ok((r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255));
      if (r === 255) white++;
    }
    assert.equal(white, 230 * 100);
  });
});

describe("k9s", () => {
  test("a 24 grid gives 6 lines of 12 braille cells, with the side words", () => {
    const { text, tooLong } = toK9s(DUCK_24, "P R O D");
    const lines = text.trimEnd().split("\n");
    assert.equal(lines.length, 6);
    assert.ok(lines[1]?.endsWith(" PIXEL"));
    assert.ok(lines[2]?.endsWith(" ARCHITECTS"));
    assert.ok(lines[4]?.endsWith(" P R O D"));
    assert.equal([...(lines[0] ?? "")].length, 12);
    assert.deepEqual(tooLong, []);
  });

  test("the dots follow the braille bit layout", () => {
    // Left column fully lit: dots 1, 2, 3, 7 → U+2847.
    assert.equal(toK9s(grid("#.\n#.\n#.\n#.\n")).text, "⡇\n");
    assert.equal(toK9s(grid(".#\n..\n..\n.#\n")).text, "⢈\n");
  });

  test("lines over 26 columns are reported", () => {
    const wide = toK9s(createGrid(60, 8));
    assert.deepEqual(wide.tooLong, [0, 1]);
    assert.ok(K9S_MAX_COLUMNS === 26);
  });
});

describe(".vox", () => {
  test("contour: the lit cells over the depth, cropped to them", () => {
    const m = toVoxModels(DUCK, 4);
    assert.ok(m);
    assert.deepEqual(m.contour.size, [46, 4, 46]);
    assert.equal(m.contour.voxels.length, 230 * 4);
    assert.ok(m.contour.voxels.every(([, , , c]) => c === VOX_WHITE));
    // Row 0 of the image is the top: z = height − 1.
    assert.ok(m.contour.voxels.some(([, , z]) => z === 45));
  });

  test("plein: brain hollow on the front face, inside in grey", () => {
    const m = toVoxModels(DUCK, 4);
    assert.ok(m);
    const front = m.plein.voxels.filter(([, y, , c]) => y === 0 && c === VOX_WHITE).length;
    const back = m.plein.voxels.filter(([, y, , c]) => y === 3 && c === VOX_WHITE).length;
    assert.equal(back, 230);
    assert.ok(front < back, "the brain is hollow on the front face");
    assert.ok(m.plein.voxels.some(([, , , c]) => c === VOX_GREY));
  });

  test("the file reads back; an empty grid has no model", () => {
    const m = toVoxModels(DUCK, 2);
    assert.ok(m);
    const back = decodeVox(encodeVox(m.plein));
    assert.deepEqual(back.size, [...m.plein.size]);
    assert.deepEqual(back.voxels, m.plein.voxels);
    assert.deepEqual(back.palette[0], [255, 255, 255, 255]);
    assert.deepEqual(back.palette[1], [60, 60, 60, 255]);
    assert.equal(back.palette.length, 256);
    assert.equal(toVoxModels(createGrid(8, 8)), null);
    assert.equal(litCount(DUCK), 230);
  });
});
