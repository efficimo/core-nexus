// The design system's pure module, not its entry point (which loads fonts):
// the tests read this file under node.
import {
  cellsOf,
  EMPTY,
  iconOf,
  type PixelIconDef,
  type Point,
  parseGrid,
  placeGrid,
} from "../../ds/components/icons/grid";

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
  brain: readonly Point[];
};

export function readDuck(text: string): Duck {
  const r = parseGrid(text);
  if (!r.ok) throw new Error(`duck-80.txt: ${r.error}`);
  const { x, y, size } = DUCK_CROP;
  const duck = placeGrid(r.grid, size, size, -x, -y);
  const brain = cellsOf(duck).filter(
    ([bx, by]) => bx >= BRAIN.x0 && bx <= BRAIN.x1 && by >= BRAIN.y0 && by <= BRAIN.y1,
  );
  const outline = placeGrid(duck, size, size);
  for (const [bx, by] of brain) outline.cells[by * size + bx] = EMPTY;
  return { duck: iconOf(duck), outline: iconOf(outline), brain };
}
