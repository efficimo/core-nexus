import assert from "node:assert/strict";
import { test } from "node:test";
import { cursorIndex, indexOfMark, listMark } from "./cursor";

const key = (s: string) => s;
const mark = { key: "c", index: 2 };

test("the cursor follows its row through a sort", () => {
  assert.equal(cursorIndex(mark, ["a", "b", "c", "d"], key), 2);
  assert.equal(cursorIndex(mark, ["d", "c", "b", "a"], key), 1);
  assert.equal(cursorIndex(mark, ["new", "a", "b", "c", "d"], key), 3);
});

test("its row gone, the cursor stays at the same place, inside the list", () => {
  assert.equal(cursorIndex(mark, ["a", "b", "d", "e"], key), 2);
  assert.equal(cursorIndex(mark, ["a"], key), 0);
  assert.equal(cursorIndex(mark, [], key), -1);
  assert.equal(cursorIndex(null, ["a"], key), -1);
});

test("an anchor whose row is gone is no anchor", () => {
  assert.equal(indexOfMark(mark, ["a", "b", "d", "e"], key), -1);
  assert.equal(indexOfMark(mark, ["d", "c"], key), 1);
});

test("the list mark changes with the list, not with the array", () => {
  assert.equal(listMark(["a", "b"], key), listMark(["a", "b"], key));
  assert.notEqual(listMark(["a", "b"], key), listMark(["b", "a"], key));
  assert.notEqual(listMark(["a", "b"], key), listMark(["a", "x", "b"], key));
  assert.notEqual(listMark([1, 2], Number), listMark(["1", "2"], key));
});
