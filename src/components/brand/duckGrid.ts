// The design system's pure module, not its entry point (which loads fonts):
// the tests read this file under node.
import { gridText, type PixelIconDef, pixelIcon } from "../../ds/components/icons/pixelIcon";

/**
 * The Core Nexus duck from its source grid (duck-80.txt, the Pixel Forge
 * template, from the logos of the Pixel Architect project), cropped to its
 * extent: 46 x 46 cells from (17, 17). Split for the loader into the
 * outline, still, and the brain, the scattered cells inside the head
 * (every lit cell of columns 12 to 26, rows 4 to 15), each one blinking
 * on its own. Pure: duck.ts hands it the text, the tests read the file.
 */
export const DUCK_CROP = { x: 17, y: 17, size: 46 } as const;
const BRAIN = { x0: 12, x1: 26, y0: 4, y1: 15 } as const;

export type Duck = {
  /** The whole duck: the logo (PixelDuck). */
  duck: PixelIconDef;
  /** The duck without its brain. */
  outline: PixelIconDef;
  /** The brain cells, [x, y], row by row. */
  brain: ReadonlyArray<readonly [number, number]>;
};

export function readDuck(text: string): Duck {
  const rows = gridText(text)
    .rows.slice(DUCK_CROP.y, DUCK_CROP.y + DUCK_CROP.size)
    .map((r) => r.slice(DUCK_CROP.x, DUCK_CROP.x + DUCK_CROP.size));
  const isBrain = (x: number, y: number) =>
    rows[y]?.[x] === "#" && x >= BRAIN.x0 && x <= BRAIN.x1 && y >= BRAIN.y0 && y <= BRAIN.y1;
  return {
    duck: pixelIcon(rows),
    outline: pixelIcon(
      rows.map((r, y) => [...r].map((c, x) => (isBrain(x, y) ? "." : c)).join("")),
    ),
    brain: rows.flatMap((r, y) =>
      [...r].flatMap((_, x) => (isBrain(x, y) ? [[x, y] as const] : [])),
    ),
  };
}
