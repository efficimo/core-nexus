import { type PixelIconDef, pixelIcon } from "@core-nexus/ds";
import DUCK_80 from "@core-nexus/implants/pixel-forge/templates/duck-80.txt?raw";

/**
 * The Core Nexus duck, read from its source grid (duck-80.txt, the Pixel
 * Forge template, from the logos of the Pixel Architect project) cropped
 * to its extent: 46 x 46 cells from (17, 17). Split in two pixel icons for
 * the loader: the outline, still, and the brain, the scattered cells
 * inside the head (every lit cell of columns 12 to 26, rows 4 to 15),
 * each one blinking on its own. The same cells as the DS's PixelDuck.
 */
const CROP = { x: 17, y: 17, size: 46 } as const;
const BRAIN = { x0: 12, x1: 26, y0: 4, y1: 15 } as const;

const rows = DUCK_80.split("\n")
  .map((r) => r.trim())
  .filter((r) => r.length > 0)
  .slice(CROP.y, CROP.y + CROP.size)
  .map((r) => r.slice(CROP.x, CROP.x + CROP.size));

const lit = (x: number, y: number) => rows[y]?.[x] === "#";

/** A brain cell: lit, inside the head. */
function isBrain(x: number, y: number): boolean {
  return lit(x, y) && x >= BRAIN.x0 && x <= BRAIN.x1 && y >= BRAIN.y0 && y <= BRAIN.y1;
}

/** The whole duck. */
export const DUCK: PixelIconDef = pixelIcon(rows);

/** The duck without its brain. */
export const DUCK_OUTLINE: PixelIconDef = pixelIcon(
  rows.map((r, y) => [...r].map((c, x) => (isBrain(x, y) ? "." : c)).join("")),
);

/** The brain cells, [x, y], row by row. */
export const DUCK_BRAIN_CELLS: ReadonlyArray<readonly [number, number]> = rows.flatMap((r, y) =>
  [...r].flatMap((_, x) => (isBrain(x, y) ? [[x, y] as const] : [])),
);
