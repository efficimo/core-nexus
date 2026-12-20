import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";
import { playWave, type Wave } from "../styles/motion";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";

/**
 * Without color, the variant is read from its shape:
 * - `primary` / `go`: solid (main action) ;
 * - `default`: outline;
 * - `danger`: outline on 25% dither;
 * - `ghost`: bare, no stroke or lip at rest (close, clear).
 */
type ButtonVariant = "default" | "primary" | "go" | "danger" | "ghost";
type ButtonSize = "sm" | "md";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** "In progress": the hatch scrolls under the label, the button is busy. */
  busy?: boolean;
  /**
   * Action wave on click: `true` (default) the wave, a number its length in
   * ticks, `false` no feedback at all.
   */
  wave?: Wave;
  /**
   * Locked: blocked by a right or a condition, not just "not now". Drawn
   * with the hatch (disabled is a dotted stroke); implies disabled. For
   * large buttons: on a compact one the hatch drowns the label.
   */
  locked?: boolean;
  /** Local corner radius, in pixels; default the global `--r`. Always capped by the height. */
  radius?: number;
  children: ReactNode;
};

/** Minimum heights, in --px (pbtn and pbtn-mini). */
const HEIGHT = { md: 14, sm: 8 } as const;

const VARIANT: Record<ButtonVariant, string> = {
  default: "pbtn-outline",
  primary: "",
  go: "",
  danger: "pbtn-danger",
  ghost: "pbtn-bare",
};

export function Button({
  variant = "default",
  size = "md",
  busy,
  wave,
  locked,
  radius,
  children,
  className,
  style,
  disabled,
  onClick,
  ...rest
}: Props): ReactElement {
  const compact = size === "sm" || variant === "ghost";
  return (
    <Frame
      as="button"
      type="button"
      // Capped by the height (min-height in --px), with the stroke: each side
      // keeps a straight pixel, the inner silhouette fits, no "clouds".
      radius={radius}
      height={compact ? HEIGHT.sm : HEIGHT.md}
      className={cx(
        "pbtn",
        VARIANT[variant],
        compact && "pbtn-mini",
        busy && "busy",
        locked && "pbtn-locked",
        className,
      )}
      aria-busy={busy || undefined}
      disabled={disabled || locked}
      style={style}
      {...rest}
      onClick={(e) => {
        // Feedback of the action: the wave sweeps the button.
        playWave(e.currentTarget, wave);
        onClick?.(e);
      }}
    >
      {/* The label is wrapped: dithered when disabled, on an ink band when
          locked, to stay legible over the hatch. */}
      <span>{children}</span>
    </Frame>
  );
}
