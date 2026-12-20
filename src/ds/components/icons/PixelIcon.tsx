import type { ReactElement, SVGProps } from "react";
import { gridPath, type PixelIconDef } from "./pixelIcon";

export type PixelIconProps = Omit<SVGProps<SVGSVGElement>, "viewBox" | "width" | "height"> & {
  /** The grid to draw. */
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
 * A pixel icon in strict pixel art: the lit cells of each row are merged
 * into rectangles of one SVG path, drawn with crisp edges in currentColor,
 * on a transparent background.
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
      <path d={gridPath(def.rows)} />
    </svg>
  );
}
