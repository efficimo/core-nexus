import type { BoardIssue, SprintBoard } from "./schemas";

/** A card, the fields the board shows. */
export type Card = {
  id: string;
  idReadable: string;
  summary: string;
  /** Every custom field with a value, by name, as text (several values joined). */
  fields: Record<string, string>;
  /** The logins it is assigned to (its Assignee field). */
  assignees?: string[];
};

export type BoardColumn = { id: string; title: string; collapsed: boolean; resolved: boolean };

/** One row: a story (issue-based swimlane), a value (attribute-based), or the cards without one. */
export type BoardLane = {
  id: string;
  /** The story's id (o-15236), when the lane is an issue. */
  issueId?: string;
  title: string;
  collapsed: boolean;
  /** Per column id: the cards YouTrack sent, and how many there are in all. */
  cells: Record<string, { cards: Card[]; count: number }>;
};

export type Board = {
  columns: BoardColumn[];
  lanes: BoardLane[];
  /** Every custom field of the board's issues, even empty, by name: the choices of the settings. */
  fieldNames?: string[];
};

type FieldValue = BoardIssue["customFields"][number]["value"];

function valueText(v: FieldValue): string | undefined {
  if (v == null) return undefined;
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) {
    const parts = v.map(valueText).filter((t): t is string => !!t);
    return parts.length ? parts.join(", ") : undefined;
  }
  return v.fullName ?? v.name ?? v.login ?? undefined;
}

/** YouTrack's field, "Assignees" when a project allows several. */
const ASSIGNEE = /^assignees?$/i;

function assigneesOf(issue: BoardIssue): string[] {
  const logins = (v: FieldValue): string[] => {
    if (Array.isArray(v)) return v.flatMap(logins);
    return v && typeof v === "object" && v.login ? [v.login] : [];
  };
  return issue.customFields.filter((f) => ASSIGNEE.test(f.name)).flatMap((f) => logins(f.value));
}

function toCard(issue: BoardIssue): Card {
  const fields: Record<string, string> = {};
  for (const f of issue.customFields) {
    const text = valueText(f.value);
    if (text) fields[f.name] = text;
  }
  return {
    id: issue.id,
    idReadable: issue.idReadable,
    summary: issue.summary,
    fields,
    assignees: assigneesOf(issue),
  };
}

/** The custom fields of the board's issues, by name: the choices of the board settings. */
export function boardFieldNames(board: Board): string[] {
  if (board.fieldNames) return board.fieldNames;
  const names = new Set<string>();
  for (const lane of board.lanes) {
    for (const cell of Object.values(lane.cells)) {
      for (const card of cell.cards) for (const n of Object.keys(card.fields)) names.add(n);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

function toCells(cells: SprintBoard["trimmedSwimlanes"][number]["cells"]): BoardLane["cells"] {
  return Object.fromEntries(
    cells.map((c) => [
      c.column.id,
      { cards: c.issues.map(toCard), count: Math.max(c.issuesCount, c.issues.length) },
    ]),
  );
}

/** The board as YouTrack gives it, in the agile's column order; an empty orphan row is left out. */
export function toBoard(raw: SprintBoard): Board {
  const columns = [...raw.columns]
    .sort((a, b) => a.agileColumn.ordinal - b.agileColumn.ordinal)
    .map((c) => ({
      id: c.id,
      title: c.agileColumn.presentation,
      collapsed: c.collapsed,
      resolved: c.agileColumn.isResolved,
    }));
  const lanes: BoardLane[] = raw.trimmedSwimlanes.map((s) => ({
    id: s.id,
    issueId: s.issue?.idReadable,
    title: s.issue?.summary ?? s.values?.map((v) => v.name).join(", ") ?? "—",
    collapsed: s.collapsed,
    cells: toCells(s.cells),
  }));
  const orphan = raw.orphanRow?.cells ?? [];
  if (orphan.some((c) => c.issuesCount > 0 || c.issues.length > 0)) {
    lanes.push({ id: "orphan", title: "No story", collapsed: false, cells: toCells(orphan) });
  }
  const names = new Set<string>();
  for (const cells of [...raw.trimmedSwimlanes.map((s) => s.cells), orphan]) {
    for (const c of cells)
      for (const i of c.issues) for (const f of i.customFields) names.add(f.name);
  }
  return { columns, lanes, fieldNames: [...names].sort((a, b) => a.localeCompare(b)) };
}

/** The cards of one person still to do, column by column. */
export type MyCards = {
  columns: { id: string; title: string; cards: Card[] }[];
  /** YouTrack sent only some of the cards of these columns: others may be theirs too. */
  partial: boolean;
};

/** The cards assigned to `login`, in the columns that do not resolve them; none: no column. */
export function cardsOf(board: Board, login: string): MyCards {
  const open = board.columns.filter((c) => !c.resolved);
  const cells = (columnId: string) => board.lanes.flatMap((l) => l.cells[columnId] ?? []);
  return {
    columns: open
      .map(({ id, title }) => ({
        id,
        title,
        cards: cells(id).flatMap((c) => c.cards.filter((card) => card.assignees?.includes(login))),
      }))
      .filter((c) => c.cards.length > 0),
    partial: open.some((c) => cells(c.id).some((cell) => cell.count > cell.cards.length)),
  };
}

/* ── Reconciliation: what changed between two versions of a board ───── */

/** Where a card sits. */
export type CardPlace = { laneId: string; columnId: string };

/** A card that went away from a place: removed, or moved elsewhere. */
export type LeavingCard = CardPlace & { card: Card };

export type BoardDiff = {
  /** Cards to switch on: new, or arrived from another place (a move). */
  entering: Set<string>;
  /** Cards still in their place whose content changed: the wave crosses them. */
  updated: Set<string>;
  /** Cards to switch off where they were: removed, or moved away. */
  leaving: LeavingCard[];
};

/** What a card shows: a change of it, in place, plays the wave. */
export function cardSignature(card: Card): string {
  return JSON.stringify([card.summary, Object.entries(card.fields).sort()]);
}

function places(board: Board): Map<string, LeavingCard> {
  const map = new Map<string, LeavingCard>();
  for (const lane of board.lanes) {
    for (const [columnId, cell] of Object.entries(lane.cells)) {
      for (const card of cell.cards) map.set(card.id, { laneId: lane.id, columnId, card });
    }
  }
  return map;
}

/** The cards that entered, moved, changed or left from `prev` to `next`; nothing on the first load. */
export function diffBoards(prev: Board | null, next: Board): BoardDiff {
  const entering = new Set<string>();
  const updated = new Set<string>();
  const leaving: LeavingCard[] = [];
  if (!prev) return { entering, updated, leaving };
  const before = places(prev);
  const after = places(next);
  for (const [id, now] of after) {
    const was = before.get(id);
    if (!was) entering.add(id);
    else if (was.laneId !== now.laneId || was.columnId !== now.columnId) {
      entering.add(id);
      leaving.push(was);
    } else if (cardSignature(was.card) !== cardSignature(now.card)) updated.add(id);
  }
  for (const [id, was] of before) if (!after.has(id)) leaving.push(was);
  return { entering, updated, leaving };
}
