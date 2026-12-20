import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";
import { playWave, type Wave } from "../styles/motion";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  /** The icon alone carries no name: the label is required. */
  "aria-label": string;
  /** A pixel icon (currentColor). */
  children: ReactNode;
  /** Wave on click; `false` none. */
  wave?: Wave;
  /** Corner radius in --px; unset: the global radius, capped by the height. */
  radius?: number;
};

/**
 * Square ghost button holding a pixel icon: 8 --px (32 px) square, takes
 * the colour of its surroundings (an Input inverts on focus). Hover and
 * keyboard focus draw a one --px frame in currentColor, visible on ink as on
 * paper. Toggles pass `aria-pressed`. Disabled: icon dithered, not-allowed.
 */
export function IconButton({
  wave,
  radius,
  className,
  onClick,
  children,
  ...rest
}: Props): ReactElement {
  return (
    <Frame
      as="button"
      type="button"
      radius={radius}
      height={8}
      className={cx("piconbtn", className)}
      {...rest}
      onClick={(e) => {
        playWave(e.currentTarget, wave);
        onClick?.(e);
      }}
    >
      {children}
    </Frame>
  );
}
