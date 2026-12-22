import { createContext, type RefObject } from "react";

export const EDGE_CARD_SIDES = ["right", "left", "top", "bottom"] as const;
export type EdgeCardSide = (typeof EDGE_CARD_SIDES)[number];
export const EDGE_CARD_ALIGNS = ["start", "center", "end"] as const;
export type EdgeCardAlign = (typeof EDGE_CARD_ALIGNS)[number];

/** What an EdgeDock sets for its cards; null for a card on its own. */
export type EdgeDockPlace = {
  side: EdgeCardSide;
  align: EdgeCardAlign;
  contained: boolean;
  /** Set once the dock is mounted: its first cards come in one after the other, a later one at once. */
  mounted: RefObject<boolean>;
};
export const EdgeDockContext = createContext<EdgeDockPlace | null>(null);

/** The middle of an edge, on a whole screen pixel: a half one would blur the steps. */
export const middleOfEdge = (shift: string) => `calc(round(down, 50%, 1px) + ${shift})`;
