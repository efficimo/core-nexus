import assert from "node:assert/strict";
import { test } from "node:test";
import { edgeFrames, snapUp } from "./edgeFrames";

const SHUT = { width: 48, height: 48 };
const OPEN = { width: 288, height: 200 };

test("it lengthens, then it grows; the way back starts with the height", () => {
  const open = edgeFrames(SHUT, OPEN, 6, 4);
  assert.deepEqual(
    open.map((f) => [f.width, f.height]),
    [
      [128, 48],
      [208, 48],
      [288, 48],
      [288, 100],
      [288, 148],
      [288, 200],
    ],
  );
  const shut = edgeFrames(OPEN, SHUT, 6, 4);
  assert.deepEqual(shut[2], { width: 288, height: 48 });
  assert.deepEqual(shut.at(-1), SHUT);
});

test("every size is a whole number of --px", () => {
  for (const ticks of [1, 2, 3, 5, 7]) {
    for (const f of edgeFrames(SHUT, OPEN, ticks, 4)) {
      assert.equal(f.width % 4, 0);
      assert.equal(f.height % 4, 0);
    }
    assert.deepEqual(edgeFrames(SHUT, OPEN, ticks, 4).at(-1), OPEN);
  }
});

test("one dimension alone takes all the ticks; nothing to do is one frame", () => {
  const f = edgeFrames(SHUT, { width: 288, height: 48 }, 6, 4);
  assert.equal(f.length, 6);
  assert.ok(f.every((s) => s.height === 48));
  assert.deepEqual(edgeFrames(OPEN, OPEN, 6, 4), [OPEN]);
});

test("snapUp", () => {
  assert.equal(snapUp(46, 4), 48);
  assert.equal(snapUp(48, 4), 48);
  assert.equal(snapUp(49, 8), 56);
});
