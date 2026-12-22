import assert from "node:assert/strict";
import { test } from "node:test";
import { snapToStep } from "./snapToStep";

test("decimal steps stay clean all the way", () => {
  let v = 0;
  const seen: number[] = [];
  for (let i = 0; i < 10; i++) {
    v = snapToStep(v + 0.1, 0, 1, 0.1);
    seen.push(v);
  }
  assert.deepEqual(seen, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
  assert.equal(snapToStep(3e-7, 0, 1, 1e-7), 3e-7);
});

test("the steps are counted from min", () => {
  assert.equal(snapToStep(1 + 2, 1, 9, 2), 3);
  assert.equal(snapToStep(3 + 2, 1, 9, 2), 5);
  assert.equal(snapToStep(0.25 + 0.5, 0.25, 3, 0.5), 0.75);
  assert.equal(snapToStep(-5 + 3, -5, 5, 3), -2);
});

test("the bounds win, and the way back is on a step", () => {
  assert.equal(snapToStep(12, 0, 10, 4), 10);
  assert.equal(snapToStep(-1, 0, 10, 4), 0);
  assert.equal(snapToStep(10 - 4, 0, 10, 4), 8);
  assert.equal(snapToStep(7.4, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, 1), 7);
});
