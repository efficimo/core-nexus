import { type CSSProperties, type ReactElement, type ReactNode, useEffect, useRef } from "react";
import { cx } from "../utils/cx";
import {
  type EdgeCardAlign,
  type EdgeCardSide,
  EdgeDockContext,
  middleOfEdge,
} from "./edgeDockContext";

export type EdgeDockProps = {
  /** The EdgeCards, in order along the edge. Each takes its side and place from here. */
  children: ReactNode;
  /** Edge of the screen they all come out of (default "right"). */
  side?: EdgeCardSide;
  /** Where along that edge: top or left, middle, bottom or right (default "center"). */
  align?: EdgeCardAlign;
  /** Distance from the corner (`start`, `end`: default 6) or from the middle (`center`: 0), in --px. */
  offset?: number;
  /** Space between two tabs, in --px (default 2). */
  gap?: number;
  /** On an edge of its container (positioned, overflow hidden), not of the screen. */
  contained?: boolean;
  /** Accessible name of the group. */
  label?: string;
  className?: string;
};

/** The tabs line up along the edge, flush against it. */
const LINE: Record<EdgeCardSide, string> = {
  right: "flex-col items-end",
  left: "flex-col items-start",
  top: "flex-row items-start",
  bottom: "flex-row items-end",
};

/**
 * Edge dock: several EdgeCards side by side along one edge. It places the
 * tabs, one after the other; a card opens from its own tab and moves no
 * other. On mount they come out of the edge in turn. The open card comes in front and covers the tabs it reaches.
 */
export function EdgeDock({
  children,
  side = "right",
  align = "center",
  offset,
  gap = 2,
  contained = false,
  label,
  className,
}: EdgeDockProps): ReactElement {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const vertical = side === "right" || side === "left";
  const along = offset ?? (align === "center" ? 0 : 6);
  const place: CSSProperties = {
    position: contained ? "absolute" : "fixed",
    [side]: 0,
    gap: `calc(${gap} * var(--px))`,
  };
  const at = `calc(${along} * var(--px))`;
  if (align === "center") {
    place[vertical ? "top" : "left"] = middleOfEdge(at);
    place.transform = `translate${vertical ? "Y" : "X"}(-50%)`;
  } else if (vertical) place[align === "start" ? "top" : "bottom"] = at;
  else place[align === "start" ? "left" : "right"] = at;

  return (
    <EdgeDockContext value={{ side, align, contained, mounted }}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset groups form fields; these are cards. */}
      <div
        role="group"
        aria-label={label}
        className={cx("pointer-events-none z-30 flex", LINE[side], className)}
        style={place}
      >
        {children}
      </div>
    </EdgeDockContext>
  );
}
