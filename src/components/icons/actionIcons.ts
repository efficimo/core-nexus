import type { PixelIconDef } from "@core-nexus/ds";
import LINK from "./actions/link.txt?pixel";
import TEAMS from "./actions/teams.txt?pixel";

/** Icons of the app's actions: 16 x 16 grids in actions/*.txt, drawn as the navigation's. */

/** A team: a bust, another behind it. */
export const ACTION_TEAMS: PixelIconDef = TEAMS;
/** A link to copy: two links of a chain. */
export const ACTION_LINK: PixelIconDef = LINK;
