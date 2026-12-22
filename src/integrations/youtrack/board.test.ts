import assert from "node:assert/strict";
import { test } from "node:test";
import { boardFieldNames, cardsOf, toBoard } from "./board";
import {
  pickBoard,
  readCardFields,
  readDialogFields,
  readSelectedBoard,
  writeCardFields,
  writeDialogFields,
  writeSelectedBoard,
} from "./cardFields";
import { sprintBoardSchema } from "./schemas";

const issue = (id: string, fields: { name: string; value: unknown }[]) => ({
  id: `2-${id}`,
  idReadable: `o-${id}`,
  summary: `Issue ${id}`,
  customFields: fields,
});

const RAW = sprintBoardSchema.parse({
  columns: [
    { id: "c2", collapsed: true, agileColumn: { id: "c2", presentation: "Done", ordinal: 2 } },
    { id: "c1", agileColumn: { id: "c1", presentation: "Open", ordinal: 0 } },
  ],
  orphanRow: { cells: [{ column: { id: "c1" }, issuesCount: 0, issues: [] }] },
  trimmedSwimlanes: [
    {
      $type: "IssueBasedSwimlane",
      id: "s1",
      issue: { idReadable: "o-1", summary: "🧭 [ISOCHRONES] Story" },
      cells: [
        {
          column: { id: "c1" },
          issuesCount: 3,
          issues: [
            issue("10", [
              { name: "Type", value: { name: "Dev Unit" } },
              { name: "Assignee", value: { login: "x", fullName: "Ada" } },
              { name: "Equipes", value: [{ name: "👾 PA" }, { name: "🏗️ Infra" }] },
              { name: "Notation", value: null },
            ]),
          ],
        },
      ],
    },
    { $type: "AttributeBasedSwimlane", id: "s2", values: [{ name: "Epic" }], cells: [] },
  ],
});

test("board: the agile's column order, lanes from stories and values, empty orphan row dropped", () => {
  const b = toBoard(RAW);
  assert.deepEqual(
    b.columns.map((c) => [c.title, c.collapsed]),
    [
      ["Open", false],
      ["Done", true],
    ],
  );
  assert.deepEqual(
    b.lanes.map((l) => [l.issueId, l.title]),
    [
      ["o-1", "🧭 [ISOCHRONES] Story"],
      [undefined, "Epic"],
    ],
  );
  assert.equal(b.lanes[0]?.cells.c1?.count, 3);
});

test("cards: every field with a value, as text; every field name offered in the settings", () => {
  const card = toBoard(RAW).lanes[0]?.cells.c1?.cards[0];
  assert.deepEqual(card?.fields, { Type: "Dev Unit", Assignee: "Ada", Equipes: "👾 PA, 🏗️ Infra" });
  // Offered in the settings: every field of the issues, the empty ones too.
  assert.deepEqual(boardFieldNames(toBoard(RAW)), ["Assignee", "Equipes", "Notation", "Type"]);
});

test("card fields: Type, Assignee and the merge request by default, kept per board", () => {
  const m = new Map<string, string>();
  const storage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
  assert.deepEqual(readCardFields("102-37", storage), ["Type", "Assignee", "Merge request URL"]);
  writeCardFields("102-37", ["Priority"], storage);
  assert.deepEqual(readCardFields("102-37", storage), ["Priority"]);
  assert.deepEqual(readCardFields("102-38", storage), ["Type", "Assignee", "Merge request URL"]);
  m.set("#core-nexus/youtrack/card-fields/102-39", "{broken");
  assert.deepEqual(readCardFields("102-39", storage), ["Type", "Assignee", "Merge request URL"]);
});

test("dialog fields: every field by default (null), kept per board", () => {
  const m = new Map<string, string>();
  const storage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
  assert.equal(readDialogFields("102-37", storage), null);
  writeDialogFields("102-37", ["Priority", "Assignee"], storage);
  assert.deepEqual(readDialogFields("102-37", storage), ["Priority", "Assignee"]);
  assert.deepEqual(readCardFields("102-37", storage), ["Type", "Assignee", "Merge request URL"]);
  m.set("#core-nexus/youtrack/dialog-fields/102-38", "[1]");
  assert.equal(readDialogFields("102-38", storage), null);
});

import type { Board, Card } from "./board";
import { diffBoards } from "./board";

const c = (id: string, summary = id, fields: Record<string, string> = {}): Card => ({
  id,
  idReadable: id,
  summary,
  fields,
});
const boardOf = (cells: Record<string, Record<string, Card[]>>): Board => ({
  columns: [],
  lanes: Object.entries(cells).map(([id, byColumn]) => ({
    id,
    title: id,
    collapsed: false,
    cells: Object.fromEntries(
      Object.entries(byColumn).map(([col, cards]) => [col, { cards, count: cards.length }]),
    ),
  })),
});

test("reconciliation: nothing on the first load", () => {
  const d = diffBoards(null, boardOf({ l: { open: [c("a")] } }));
  assert.equal(d.entering.size, 0);
  assert.equal(d.updated.size, 0);
  assert.equal(d.leaving.length, 0);
});

test("reconciliation: new, changed, moved and removed cards; the rest untouched", () => {
  const prev = boardOf({ l1: { open: [c("same"), c("edit", "old"), c("move"), c("gone")] } });
  const next = boardOf({
    l1: { open: [c("same"), c("edit", "new title"), c("born")], review: [c("move")] },
  });
  const d = diffBoards(prev, next);
  assert.deepEqual([...d.entering].sort(), ["born", "move"]);
  assert.deepEqual([...d.updated], ["edit"]);
  assert.deepEqual(d.leaving.map((l) => [l.card.id, l.laneId, l.columnId]).sort(), [
    ["gone", "l1", "open"],
    ["move", "l1", "open"],
  ]);
});

test("reconciliation: a field change updates the card in place, a reorder does nothing", () => {
  const prev = boardOf({ l: { open: [c("a", "A", { Type: "Bug" }), c("b")] } });
  const next = boardOf({ l: { open: [c("b"), c("a", "A", { Type: "Feature" })] } });
  const d = diffBoards(prev, next);
  assert.deepEqual([...d.updated], ["a"]);
  assert.equal(d.entering.size, 0);
  const reordered = diffBoards(
    prev,
    boardOf({ l: { open: [c("b"), c("a", "A", { Type: "Bug" })] } }),
  );
  assert.equal(reordered.entering.size + reordered.updated.size + reordered.leaving.length, 0);
});

test("selected board: the URL's, else the one kept, else the first; starred only", () => {
  const m = new Map<string, string>();
  const storage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
  assert.equal(readSelectedBoard(storage), null);
  writeSelectedBoard("102-38", storage);
  assert.equal(readSelectedBoard(storage), "102-38");
  const stars = ["102-37", "102-38", "102-49"];
  assert.equal(pickBoard(stars, "102-49", "102-38"), "102-49");
  assert.equal(pickBoard(stars, undefined, "102-38"), "102-38");
  assert.equal(pickBoard(stars, "999", "102-38"), "102-38");
  assert.equal(pickBoard(stars, undefined, "102-99"), "102-37");
  assert.equal(pickBoard([], undefined, "102-38"), undefined);
});

test("my cards: by login, in the open columns, and whether YouTrack sent them all", () => {
  const ada = { name: "Assignee", value: { login: "ada", fullName: "Ada" } };
  const cell = (column: string, issuesCount: number, issues: ReturnType<typeof issue>[]) => ({
    column: { id: column },
    issuesCount,
    issues,
  });
  const board = (count: number) =>
    toBoard(
      sprintBoardSchema.parse({
        columns: [
          { id: "open", agileColumn: { id: "a", presentation: "Open", ordinal: 0 } },
          { id: "wip", agileColumn: { id: "b", presentation: "In progress", ordinal: 1 } },
          {
            id: "done",
            agileColumn: { id: "c", presentation: "Done", ordinal: 2, isResolved: true },
          },
        ],
        orphanRow: {
          cells: [
            cell("wip", 1, [
              issue("3", [{ name: "Assignees", value: [{ login: "bran" }, { login: "ada" }] }]),
            ]),
          ],
        },
        trimmedSwimlanes: [
          {
            id: "s1",
            cells: [
              cell("open", count, [issue("1", [{ name: "Reviewer", value: { login: "ada" } }])]),
              cell("wip", 1, [issue("2", [ada])]),
              cell("done", 40, [issue("4", [ada])]),
            ],
          },
        ],
      }),
    );
  const mine = cardsOf(board(1), "ada");
  assert.deepEqual(
    mine.columns.map((c) => [c.title, c.cards.map((card) => card.idReadable)]),
    [["In progress", ["o-2", "o-3"]]],
  );
  assert.equal(mine.partial, false);
  assert.equal(cardsOf(board(5), "ada").partial, true);
  assert.deepEqual(cardsOf(board(1), "zoe").columns, []);
});
