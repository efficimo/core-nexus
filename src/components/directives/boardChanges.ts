import {
  type Board,
  type BoardDiff,
  type CardPlace,
  diffBoards,
  type LeavingCard,
} from "@core-nexus/integrations/youtrack/board";

/** A card that left, shown where it was until it is switched off. */
export type Ghost = LeavingCard & {
  /** Its own: a card may leave the same cell twice before the first ghost is gone. */
  key: number;
};

/**
 * What to animate from `prev` to `next`. Nothing when the page is hidden:
 * the frames that end an animation do not come there, ghosts would pile up
 * and all play on return. What changed meanwhile is simply there.
 */
export function boardChanges(prev: Board | null, next: Board, hidden: boolean): BoardDiff {
  return diffBoards(hidden ? null : prev, next);
}

/** The places drawn: a folded lane, a collapsed or a removed column or lane show no card. */
export function drawnPlaces(
  board: Board,
  folded: Readonly<Record<string, boolean>>,
): (place: CardPlace) => boolean {
  const lanes = new Set(board.lanes.filter((l) => !folded[l.id]).map((l) => l.id));
  const columns = new Set(board.columns.filter((c) => !c.collapsed).map((c) => c.id));
  return ({ laneId, columnId }) => lanes.has(laneId) && columns.has(columnId);
}

/** The ghosts still to switch off, then those of `leaving`. */
export function addGhosts(ghosts: readonly Ghost[], leaving: readonly LeavingCard[]): Ghost[] {
  const next = (ghosts.at(-1)?.key ?? 0) + 1;
  return [...ghosts, ...leaving.map((l, i) => ({ ...l, key: next + i }))];
}
