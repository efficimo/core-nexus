import assert from "node:assert/strict";
import { test } from "node:test";
import type { Board, Card } from "@core-nexus/integrations/youtrack/board";
import { addGhosts, boardChanges, drawnPlaces } from "./boardChanges";

const card = (id: string): Card => ({ id, idReadable: id, summary: id, fields: {} });

/** One lane, two columns, and a collapsed one. */
function board(open: string[], done: string[]): Board {
  const column = (id: string, collapsed = false) => ({
    id,
    title: id,
    collapsed,
    resolved: false,
  });
  const cell = (ids: string[]) => ({ cards: ids.map(card), count: ids.length });
  return {
    columns: [column("open"), column("done"), column("info", true)],
    lanes: [
      { id: "l1", title: "l1", collapsed: false, cells: { open: cell(open), done: cell(done) } },
    ],
  };
}

test("a change made while the page is hidden is not animated", () => {
  const [before, after] = [board(["a", "b"], []), board(["b", "c"], ["a"])];
  const seen = boardChanges(before, after, false);
  assert.deepEqual([...seen.entering].sort(), ["a", "c"]);
  assert.equal(seen.leaving.length, 1);
  const unseen = boardChanges(before, after, true);
  assert.equal(unseen.entering.size + unseen.updated.size + unseen.leaving.length, 0);
});

test("a card that leaves the same cell twice has two ghosts, each its own key", () => {
  const { leaving } = boardChanges(board(["a"], []), board([], ["a"]), false);
  const twice = addGhosts(addGhosts([], leaving), leaving);
  assert.deepEqual(
    twice.map((g) => g.card.id),
    ["a", "a"],
  );
  assert.equal(new Set(twice.map((g) => g.key)).size, 2);
  // The first one gone, the next still gets a key of its own.
  const next = addGhosts(twice.slice(1), leaving);
  assert.equal(new Set(next.map((g) => g.key)).size, 2);
});

test("nothing is drawn in a folded lane, a collapsed column or a lane that is gone", () => {
  const at = (laneId: string, columnId: string) => ({ laneId, columnId });
  const places = [at("l1", "open"), at("l1", "info"), at("gone", "open")];
  assert.deepEqual(places.filter(drawnPlaces(board([], []), {})), [at("l1", "open")]);
  assert.deepEqual(places.filter(drawnPlaces(board([], []), { l1: true })), []);
});
