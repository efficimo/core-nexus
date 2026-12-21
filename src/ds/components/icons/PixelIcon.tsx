import type { ReactElement, SVGProps } from "react";
import type { PixelIconDef } from "./grid";

export type PixelIconProps = Omit<SVGProps<SVGSVGElement>, "viewBox" | "width" | "height"> & {
  /** The icon to draw: a `?pixel` import, or iconOf() of a grid. */
  def: PixelIconDef;
  /**
   * Integer scale factor: the icon is `w` x `scale` by `h` x `scale`
   * pixels, one grid cell per pixel or more. A non-integer factor would
   * produce uneven cells; it is rounded, and never below 1. Default 1.
   */
  scale?: number;
  /** Accessible name; when omitted, the icon is decorative. */
  label?: string;
};

/**
 * A pixel icon in strict pixel art: its path, the ink cells of each row
 * merged into rectangles (computed once, at build time for the `?pixel`
 * imports), drawn with crisp edges in currentColor, on a transparent
 * background.
 */
export function PixelIcon({ def, scale = 1, label, ...rest }: PixelIconProps): ReactElement {
  const k = Math.max(1, Math.round(scale));
  return (
    <svg
      viewBox={`0 0 ${def.w} ${def.h}`}
      width={def.w * k}
      height={def.h * k}
      shapeRendering="crispEdges"
      fill="currentColor"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
    >
      <path d={def.d} />
    </svg>
  );
}
