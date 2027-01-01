import { DUCK } from "@core-nexus/components/brand/duck";
import type { PixelIconDef } from "@core-nexus/ds";
import BASTION from "./emblems/bastion.txt?pixel";
import COMPASS from "./emblems/compass.txt?pixel";
import PRIME from "./emblems/nexus-prime.txt?pixel";
import PLAN from "./emblems/plan.txt?pixel";

/**
 * The emblems of the lore: the city's, and one icon per Architect. Grids of
 * Pixel Forge (emblems/*.txt), offered there as models (templates.ts), all
 * on the 46 x 46 grid of the duck: a one-cell stroke, and one solid part.
 */

/** Nexus Prime: a winged diamond around a slim one. */
export const EMBLEM_NEXUS_PRIME: PixelIconDef = PRIME;
/** L'Architecte: a cube held in a larger one. */
export const EMBLEM_PLAN: PixelIconDef = PLAN;
/** Le Gardien: a shield around the diamond of Nexus Prime. */
export const EMBLEM_BASTION: PixelIconDef = BASTION;
/** L'Éclaireur: a compass, half of its needle solid. */
export const EMBLEM_COMPASS: PixelIconDef = COMPASS;
/** Pixo: the duck of the logo itself. */
export const EMBLEM_PIXO: PixelIconDef = DUCK;
