import DUCK_80 from "@core-nexus/implants/pixel-forge/templates/duck-80.txt?raw";
import { readDuck } from "./duckGrid";

/** The Core Nexus duck, read once from duck-80.txt (duckGrid.ts). */
const { duck, outline, brain } = readDuck(DUCK_80);

/** The whole duck: the logo. */
export const DUCK = duck;
/** The duck without its brain (DuckLoader). */
export const DUCK_OUTLINE = outline;
/** The brain cells, [x, y], row by row (DuckLoader). */
export const DUCK_BRAIN_CELLS = brain;
