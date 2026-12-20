import type { ReactElement } from "react";
import { PixelIcon, type PixelIconProps } from "./PixelIcon";
import { EYE, EYE_OFF, pixelIcon } from "./pixelIcon";

type Props = Omit<PixelIconProps, "def" | "scale"> & {
  /** Screen pixels per grid cell, a whole number. Default 2. */
  cell?: number;
};

const EYE_DEF = pixelIcon(EYE);
const EYE_OFF_DEF = pixelIcon(EYE_OFF);

/** Pixel eye: "show" (the content is hidden). */
export function EyeIcon({ cell = 2, ...rest }: Props): ReactElement {
  return <PixelIcon def={EYE_DEF} scale={cell} {...rest} />;
}

/** Pixel eye, struck through: "hide" (the content is shown). */
export function EyeOffIcon({ cell = 2, ...rest }: Props): ReactElement {
  return <PixelIcon def={EYE_OFF_DEF} scale={cell} {...rest} />;
}
