import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";
import { playWave, type Wave } from "../styles/motion";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";

/**
 * Without color, the variant is read from its shape:
 * - `solid`: solid paper (main action);
 * - `outline`: one --px stroke (default);
 * - `danger`: outline on 25% dither;
 * - `ghost`: bare, no stroke or lip at rest (close, clear).
 */
export const BUTTON_VARIANTS = ["solid", "outline", "danger", "ghost"] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];
export const BUTTON_SIZES = ["md", "sm"] as const;
export type ButtonSize = (typeof BUTTON_SIZES)[number];

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * "In progress": the hatch scrolls under the label. A busy button is
   * aria-busy and aria-disabled, ignores clicks and plays no wave; it keeps
   * the focus (unlike `disabled`), so the keyboard does not lose its place.
   */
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
  outline: "pbtn-outline",
  solid: "",
  danger: "pbtn-danger",
  ghost: "pbtn-bare",
};

export function Button({
  variant = "outline",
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
        busy && "pbusy",
        locked && "pbtn-locked",
        className,
      )}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      disabled={disabled || locked}
      style={style}
      {...rest}
      onClick={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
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
