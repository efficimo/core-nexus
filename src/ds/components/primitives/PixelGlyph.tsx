import type { ReactElement } from "react";
import { gridPath, type PixelGrid } from "../icons/pixelIcon";

/**
 * Small 5 x 5 control glyphs, drawn on the pixel grid in currentColor:
 * they replace the Unicode signs (✕ + − ▲ ▼ ✓ ! ◈) whose shape depends on
 * the font.
 */
const GLYPHS = {
  cross: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  /** The smallest readable cross, 3 x 3: the close buttons. */
  x: ["#.#", ".#.", "#.#"],
  plus: ["..#..", "..#..", "#####", "..#..", "..#.."],
  up: [".....", "..#..", ".###.", "#####", "....."],
  down: [".....", "#####", ".###.", "..#..", "....."],
  minus: [".....", ".....", "#####", ".....", "....."],
  check: [".....", "....#", "...#.", "#.#..", ".#..."],
  bang: ["..#..", "..#..", "..#..", ".....", "..#.."],
  diamond: ["..#..", ".###.", "#####", ".###.", "..#.."],
} as const satisfies Record<string, PixelGrid>;

export type PixelGlyphName = keyof typeof GLYPHS;

type Props = {
  glyph: PixelGlyphName;
  /** Screen pixels per grid cell, a whole number. Default 2. */
  cell?: number;
  className?: string;
};

/** Decorative (aria-hidden): the control around it carries the name. */
export function PixelGlyph({ glyph, cell = 2, className }: Props): ReactElement {
  const grid: PixelGrid = GLYPHS[glyph];
  const w = grid[0]?.length ?? 0;
  const k = Math.max(1, Math.round(cell));
  return (
    <svg
      viewBox={`0 0 ${w} ${grid.length}`}
      width={w * k}
      height={grid.length * k}
      shapeRendering="crispEdges"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d={gridPath(grid)} />
    </svg>
  );
}
