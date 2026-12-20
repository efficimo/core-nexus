import { PixelIcon, type PixelIconProps } from "@core-nexus/ds";
import type { ReactElement } from "react";
import { DUCK } from "./duck";

type Props = Omit<PixelIconProps, "def">;

/**
 * Core Nexus logo: the full pixel duck (46 x 46 cells, from duck-80.txt),
 * drawn by PixelIcon in the text colour. `scale`: a whole factor, the duck
 * is 46 x scale pixels. `label`: accessible name, decorative without one.
 */
export function PixelDuck(props: Props): ReactElement {
  return <PixelIcon def={DUCK} {...props} />;
}
