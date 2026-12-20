import type { ReactElement } from "react";
import { ICONS } from "./icons";
import { PixelIcon, type PixelIconProps } from "./PixelIcon";

type Props = Omit<PixelIconProps, "def" | "scale"> & {
  /** Screen pixels per grid cell, a whole number. Default 2. */
  cell?: number;
};

/** Pixel eye: "show" (the content is hidden). */
export function EyeIcon({ cell = 2, ...rest }: Props): ReactElement {
  return <PixelIcon def={ICONS.eye} scale={cell} {...rest} />;
}

/** Pixel eye, struck through: "hide" (the content is shown). */
export function EyeOffIcon({ cell = 2, ...rest }: Props): ReactElement {
  return <PixelIcon def={ICONS["eye-off"]} scale={cell} {...rest} />;
}
