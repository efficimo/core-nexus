import type { ReactElement, SVGProps } from "react";
import { EYE, EYE_OFF, gridPath, type PixelGrid } from "./pixelIcon";

type Props = Omit<SVGProps<SVGSVGElement>, "viewBox"> & {
  /** Screen pixels per grid cell, a whole number. Default 2. */
  cell?: number;
};

function PixelIcon({ grid, cell = 2, ...rest }: Props & { grid: PixelGrid }): ReactElement {
  const w = grid[0]?.length ?? 0;
  const h = grid.length;
  const k = Math.max(1, Math.round(cell));
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * k}
      height={h * k}
      shapeRendering="crispEdges"
      fill="currentColor"
      aria-hidden="true"
      {...rest}
    >
      <path d={gridPath(grid)} />
    </svg>
  );
}

const EYE_PATH_GRID = EYE;
const EYE_OFF_GRID = EYE_OFF;

/** Pixel eye: "show" (the content is hidden). */
export function EyeIcon(props: Props): ReactElement {
  return <PixelIcon grid={EYE_PATH_GRID} {...props} />;
}

/** Pixel eye, struck through: "hide" (the content is shown). */
export function EyeOffIcon(props: Props): ReactElement {
  return <PixelIcon grid={EYE_OFF_GRID} {...props} />;
}
