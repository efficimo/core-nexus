import assert from "node:assert/strict";
import { test } from "node:test";
import { sortBoards } from "./boards";
import type { Agile } from "./schemas";

const board = (name: string, favorite = false): Agile => ({
  id: name,
  name,
  favorite,
  projects: [],
});

test("favourites first, then the others, each group by name", () => {
  const sorted = sortBoards([
    board("Zeta"),
    board("beta", true),
    board("Alpha"),
    board("🧩 Delta"),
    board("Alpha 10", true),
    board("Alpha 9", true),
  ]).map((b) => b.name);
  assert.deepEqual(sorted, ["Alpha 9", "Alpha 10", "beta", "Alpha", "🧩 Delta", "Zeta"]);
});
