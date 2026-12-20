import type { ReactElement } from "react";
import { clipPath, px } from "../styles/pixel";
import { usePixelRadius } from "../styles/pixelStyle";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";

/** Bar height, in pixels (--px): one stroke pixel, four inside, one stroke pixel. */
const HEIGHT = 6;

type Props = {
  /** Progress, from 0 to 1. */
  value: number;
  /** Number of notches: the bar advances in whole blocks, never continuously. */
  steps?: number;
  /**
   * Local corner radius, in pixels. Undefined: the global radius. Capped
   * at 2, the most a bar of this height can hold (a straight pixel on each
   * side, or it ends in a spike).
   */
  radius?: number;
  label?: string;
  className?: string;
};

/**
 * Progress bar: a Frame with stepped corners, paper fill in notches.
 * The fill is set one ink pixel inside the stroke, so a single notch never
 * merges with it. It spans that whole track and is clipped by the track
 * silhouette: its corners follow the frame whatever the progress. The track
 * is two pixels tall, so its own corner is at most one step.
 */
export function ProgressBar({ value, steps = 20, radius, label, className }: Props): ReactElement {
  const v = Math.max(0, Math.min(1, value));
  const filled = Math.round(v * steps) / steps;
  const r = usePixelRadius(radius, HEIGHT);
  return (
    <Frame
      as="span"
      radius={r}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      className={cx("inline-block align-middle w-60 max-w-full mx-2", className)}
      style={{ height: px(HEIGHT) }}
    >
      <span
        className="absolute inset-0"
        style={{
          // The track, one ink pixel inside the stroke: two pixels tall, so
          // its own corner is one step at most, and only from r = 2.
          clipPath: clipPath(r >= 2 ? 1 : 0, 2),
          // The notch edge is measured on the track, between the two ink gaps.
          // At 0 % nothing is painted: a zero-width stop still leaves a sliver.
          background:
            filled === 0
              ? "none"
              : `linear-gradient(to right, var(--paper) calc(2 * var(--px) + ${filled} * (100% - 4 * var(--px))), transparent 0)`,
        }}
      />
    </Frame>
  );
}
