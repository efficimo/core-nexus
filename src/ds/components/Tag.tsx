import type { CSSProperties, ReactElement, ReactNode } from "react";
import { px } from "../styles/pixel";
import { useFrameVars } from "../styles/pixelStyle";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";

export type TagTone = "solid" | "outline";

type Props = {
  children: ReactNode;
  /** `solid`: solid paper (default); `outline`: one --px frame. */
  tone?: TagTone;
  /**
   * Status dot before the label: `true` fixed, `"blink"` a live state
   * ("online") that blinks slowly (--blink-slow-ticks). Only the dot blinks;
   * under reduced motion it stays on.
   */
  dot?: boolean | "blink";
  /**
   * Local corner radius, in pixels. Undefined: the global radius.
   * Capped by the tag height (2 for both tones), so the stairs never meet
   * nor eat the label.
   */
  radius?: number;
  className?: string;
};

/**
 * Heights, in pixels (--px): whole pixels, so the stairs land on the grid.
 * A tag is at least as wide as it is tall: a one-letter tag stays a square
 * with its four corners apart.
 */
const HEIGHT: Record<TagTone, number> = { solid: 5, outline: 7 };

/** Tag: the smallest unit of the style, built from tokens only. */
export function Tag({ children, tone = "solid", dot, radius, className }: Props): ReactElement {
  const h = HEIGHT[tone];
  // Solid: a flat silhouette, no stroke, capped by its own height.
  const solidClip = useFrameVars(radius, h, 0);
  const classes = cx(
    "inline-flex items-center justify-center gap-1 font-display text-[10px] leading-none tracking-wider uppercase whitespace-nowrap",
    className,
  );
  const size = { height: px(h), minWidth: px(h) };
  const label = dot ? (
    <>
      <span aria-hidden="true" className={cx(dot === "blink" && "animate-blink-slow")}>
        ●
      </span>
      {children}
    </>
  ) : (
    children
  );
  if (tone === "outline") {
    // A frame with a stroke: its inner silhouette must fit as well (Frame caps it).
    return (
      <Frame as="span" radius={radius} height={h} className={cx("px-3", classes)} style={size}>
        {label}
      </Frame>
    );
  }
  return (
    <span
      className={cx("pinv px-2 pclip", classes)}
      style={{ ...solidClip, ...size } as CSSProperties}
    >
      {label}
    </span>
  );
}
