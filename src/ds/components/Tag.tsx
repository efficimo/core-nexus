import type { CSSProperties, ReactElement, ReactNode } from "react";
import { useOffscreenPause } from "../styles/motion";
import { px } from "../styles/pixel";
import { useFrameVars } from "../styles/pixelStyle";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";
import { type Status, StatusGlyph } from "./status";
import { type Tone, ToneMark, toneInverted } from "./tone";

export const TAG_VARIANTS = ["solid", "outline"] as const;
export type TagVariant = (typeof TAG_VARIANTS)[number];

type Props = {
  children: ReactNode;
  /** `solid`: solid paper (default); `outline`: one --px frame. */
  variant?: TagVariant;
  /** State sign before the label (✓ ! ✕ as pixel glyphs); the label says the rest. */
  status?: Status;
  /**
   * Gravity (tone.tsx): "!" (warning) or "!!" (error, danger) before the
   * label, with the hidden "Warning:" / "Error:"; no sign, too small. Unless
   * `variant` is given, warning is an outline tag, error and danger solid.
   */
  tone?: Tone;
  /**
   * Status dot before the label: `true` fixed, `"blink"` a live state
   * ("online") that blinks slowly (--blink-slow-ticks). Only the dot blinks;
   * under reduced motion it stays on.
   */
  dot?: boolean | "blink";
  /**
   * Local corner radius, in pixels. Undefined: the global radius.
   * Capped by the tag height (2 for both variants), so the stairs never meet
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
const HEIGHT: Record<TagVariant, number> = { solid: 5, outline: 7 };

/** Tag: the smallest unit of the style, built from tokens only. */
export function Tag({
  children,
  variant: variantProp,
  status,
  tone,
  dot,
  radius,
  className,
}: Props): ReactElement {
  const variant = variantProp ?? (tone && !toneInverted(tone) ? "outline" : "solid");
  const h = HEIGHT[variant];
  // Solid: a flat silhouette, no stroke, capped by its own height.
  const solidClip = useFrameVars(radius, h, 0);
  const classes = cx(
    "inline-flex items-center justify-center gap-1 font-display text-[10px] leading-none tracking-wider uppercase whitespace-nowrap",
    className,
  );
  const size = { height: px(h), minWidth: px(h) };
  const pauseDot = useOffscreenPause<HTMLSpanElement>(dot === "blink");
  const label = (
    <>
      {dot && (
        <span
          ref={pauseDot}
          aria-hidden="true"
          className={cx(
            "inline-block size-1.5 bg-current",
            dot === "blink" && "animate-blink-slow",
          )}
        />
      )}
      {status && <StatusGlyph status={status} cell={1} />}
      {tone && <ToneMark tone={tone} sign={false} />}
      {children}
    </>
  );
  if (variant === "outline") {
    // A frame with a stroke: its inner silhouette must fit as well (Frame caps it).
    // The text takes its colour from the same tokens as the fill (paper on
    // ink), never from the surroundings: in an inverted zone (active tab,
    // selected row) the inherited colour is ink, the colour of the fill.
    return (
      <Frame
        as="span"
        radius={radius}
        height={h}
        className={cx("px-3", classes)}
        style={{ ...size, color: "var(--paper)" }}
      >
        {label}
      </Frame>
    );
  }
  // Solid: paper ground, ink text (pinv sets both), whatever the surroundings.
  return (
    <span
      className={cx("pinv px-2 pclip", classes)}
      style={{ ...solidClip, ...size } as CSSProperties}
    >
      {label}
    </span>
  );
}
