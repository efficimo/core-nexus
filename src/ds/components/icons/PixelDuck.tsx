import type { ReactElement, SVGProps } from "react";
import { DUCK_CELLS, DUCK_PATH } from "./duckPixels";

type Props = Omit<SVGProps<SVGSVGElement>, "viewBox" | "width" | "height"> & {
  /**
   * Integer scale factor: the duck is 46 x `scale` pixels,
   * one grid cell per pixel or more. A non-integer factor would
   * produce uneven cells; it is rounded.
   */
  scale?: number;
  /** Accessible name; when omitted, the logo is decorative. */
  label?: string;
};

/** Core Nexus logo: the full pixel duck, follows the text color. */
export function PixelDuck({ scale = 1, label, ...rest }: Props): ReactElement {
  const size = DUCK_CELLS * Math.max(1, Math.round(scale));
  return (
    <svg
      viewBox={`0 0 ${DUCK_CELLS} ${DUCK_CELLS}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      fill="currentColor"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
    >
      <path d={DUCK_PATH} />
    </svg>
  );
}
