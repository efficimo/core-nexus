import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { toPng, toSvg } from "./export";
import { templateText } from "./fixtures";
import type { Grid } from "./grid";
import { decodePng } from "./png";
import { parseTxt } from "./txt";

function grid(text: string): Grid {
  const r = parseTxt(text);
  if (!r.ok) throw new Error(r.error);
  return r.grid;
}

const DUCK = grid(templateText("duck-80"));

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
