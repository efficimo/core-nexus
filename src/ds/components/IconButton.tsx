import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";
import { type Glint, playGlintProp, playWave, type Wave } from "../styles/motion";
import { type PaletteFill, paletteFill } from "../styles/palette";
import { cx } from "../utils/cx";
import { CountdownRing, RING_RADIUS, ringSize } from "./primitives/CountdownRing";
import { Frame } from "./primitives/Frame";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  /** The icon alone carries no name: the label is required. */
  "aria-label": string;
  /** A pixel icon (currentColor). */
  children: ReactNode;
  /** Wave on click, off by default: `true` the wave, a number its length in ticks. */
  wave?: Wave;
  /** Glint on click, off by default: a star on a corner (`true` the top-right one); combines with `wave`. */
  glint?: Glint;
  /** Corner radius in --px; unset: the global radius, capped by the height. */
  radius?: number;
  /**
   * The shape: `ghost` (default) shows its stroke on hover and focus only,
   * `outline` always.
   */
  variant?: IconButtonVariant;
  /** Selected: solid paper, icon inverted, `aria-pressed` (a toggle). Wins over `fill`. */
  selected?: boolean;
  /** The ground, from the palette; "none" by default (the surroundings). */
  fill?: PaletteFill;
  /**
   * A countdown around the icon (CountdownRing): the button grows to the
   * ring's side (13 --px, or 2 × radius + 1). The time left is not announced: say in `aria-label` that
   * the action happens on its own (e.g. "Dismiss (closes automatically)").
   */
  countdown?: { duration: number; paused?: boolean; onDone?: () => void; radius?: number };
};

export const ICON_BUTTON_VARIANTS = ["ghost", "outline"] as const;
export type IconButtonVariant = (typeof ICON_BUTTON_VARIANTS)[number];

/**
 * Square ghost button holding a pixel icon: 8 --px (32 px) square, takes
 * the colour and the ground of its surroundings (paper in an inverted
 * header). Hover and
 * keyboard focus draw a one --px frame in currentColor, visible on ink as on
 * paper. `selected` (a toggle, `aria-pressed`) is solid paper, as on
 * Button. Disabled: icon dithered, not-allowed.
 */
export function IconButton({
  wave = false,
  glint = false,
  radius,
  variant = "ghost",
  selected,
  fill = "none",
  countdown,
  className,
  style,
  onClick,
  children,
  ...rest
}: Props): ReactElement {
  const ground = paletteFill(fill);
  const ring = countdown ? ringSize(countdown.radius ?? RING_RADIUS) : 0;
  return (
    <Frame
      as="button"
      type="button"
      radius={radius}
      height={countdown ? ring : 8}
      className={cx(
        "piconbtn",
        variant === "outline" && "piconbtn-outline",
        ground && "piconbtn-filled",
        className,
      )}
      aria-pressed={selected}
      style={{
        ...style,
        ...(ground ? { ["--btn-fill" as string]: ground } : undefined),
        ...(countdown
          ? { width: `calc(${ring} * var(--px))`, height: `calc(${ring} * var(--px))` }
          : undefined),
      }}
      {...rest}
      onClick={(e) => {
        playWave(e.currentTarget, wave);
        playGlintProp(e.currentTarget, glint);
        onClick?.(e);
      }}
    >
      {countdown ? (
        <CountdownRing
          duration={countdown.duration}
          paused={countdown.paused}
          onDone={countdown.onDone}
          radius={countdown.radius}
        >
          {children}
        </CountdownRing>
      ) : (
        children
      )}
    </Frame>
  );
}
