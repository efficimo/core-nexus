import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";
import { type Glint, playGlintProp, playWave, type Wave } from "../styles/motion";
import { type PaletteFill, paletteFill } from "../styles/palette";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";
import { ToneMark } from "./tone";

/**
 * The shape only, no order of importance:
 * - `outline`: one --px stroke (default);
 * - `ghost`: bare, no stroke or lip at rest (close, clear).
 * What used to be a "solid" button is the selected state (`selected`), and
 * a destructive action `danger` (the filled error sign and "!!" before the
 * label, as in a danger dialog's title: legible at every size).
 */
export const BUTTON_VARIANTS = ["outline", "ghost"] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];
export const BUTTON_SIZES = ["md", "sm"] as const;
export type ButtonSize = (typeof BUTTON_SIZES)[number];

type Props = ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Selected: solid paper, label inverted, as the selected rows of DataGrid
   * and DataList and the current tab. Sets `aria-pressed` (a toggle button);
   * left undefined, the button is not a toggle. Still clickable. Wins over
   * `fill`.
   */
  selected?: boolean;
  /**
   * The ground of the button, from the palette (dithers, hatch, categorical
   * families); "none" by default. On a pattern the label sits on an ink
   * band, to stay legible. Kept when disabled; the hatch of `locked` and
   * `busy` wins over it.
   */
  fill?: PaletteFill;
  /**
   * A destructive action (delete, disconnect, purge): the filled error sign
   * and "!!" before the label, a hidden "Danger:" for screen readers. The
   * frame and the ground stay those of the shape.
   */
  danger?: boolean;
  /**
   * "In progress": the hatch scrolls under the label. A busy button is
   * aria-busy and aria-disabled, ignores clicks and plays no wave; it keeps
   * the focus (unlike `disabled`), so the keyboard does not lose its place.
   */
  busy?: boolean;
  /**
   * Action wave on click, off by default (as in Log, DataGrid, DataList):
   * `true` the wave (16 ticks), a number its length in ticks, `false` or
   * omitted none, not even the inversion of reduced motion.
   */
  wave?: Wave;
  /**
   * Glint on click, off by default: a star on a corner of the button
   * (`true` the top-right one, or a corner), overflowing the frame.
   * Combines with `wave`.
   */
  glint?: Glint;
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

export function Button({
  variant = "outline",
  size = "md",
  selected,
  fill = "none",
  danger = false,
  busy,
  wave = false,
  glint = false,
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
  const ground = paletteFill(fill);
  return (
    <Frame
      as="button"
      type="button"
      // Capped by the height (min-height in --px), with the stroke: each side
      // keeps a straight pixel, the inner silhouette fits, no "clouds".
      radius={radius}
      height={compact ? HEIGHT.sm : HEIGHT.md}
      busy={busy}
      className={cx(
        "pbtn",
        variant === "ghost" && "pbtn-bare",
        ground && "pbtn-filled",
        compact && "pbtn-mini",
        locked && "pbtn-locked",
        className,
      )}
      aria-pressed={selected}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      disabled={disabled || locked}
      style={ground ? { ...style, ["--btn-fill" as string]: ground } : style}
      {...rest}
      onClick={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
        // Feedback of the action: the wave sweeps the button.
        playWave(e.currentTarget, wave);
        playGlintProp(e.currentTarget, glint);
        onClick?.(e);
      }}
    >
      {/* The label is wrapped twice: the outer span carries the ink band
          that keeps it legible over a pattern (fill, locked, busy), the inner
          one is dithered when disabled, without dithering the band. */}
      <span>
        {danger ? (
          <span className="inline-flex items-center gap-2">
            <ToneMark tone="danger" />
            {children}
          </span>
        ) : (
          <span>{children}</span>
        )}
      </span>
    </Frame>
  );
}
