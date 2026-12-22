import assert from "node:assert/strict";
import { test } from "node:test";
import { coverageOf, monthStatus } from "./coverage";

const error = new Error("The worker answered 500.");
const blocks = ["2026-10", "2027-01", "2027-04", "2027-07"];

test("a block is loaded once it has data, even when a later refresh failed", () => {
  const coverage = coverageOf(blocks, [
    { data: [], error: null },
    { data: [], error },
    { data: undefined, error },
    { data: undefined, error: null },
  ]);
  assert.deepEqual(coverage, { loaded: ["2026-10", "2027-01"], failed: ["2027-04"] });
  assert.equal(monthStatus("2026-12", coverage), "loaded");
  assert.equal(monthStatus("2027-02", coverage), "loaded");
  assert.equal(monthStatus("2027-06", coverage), "failed");
  assert.equal(monthStatus("2027-07", coverage), "loading");
});

test("a month out of every block asked for is loading, never loaded", () => {
  assert.equal(monthStatus("2031-03", coverageOf(blocks, [])), "loading");
  assert.equal(monthStatus("2031-03", { loaded: blocks, failed: [] }), "loading");
});
