import { PixelIcon, type PixelIconDef, type PixelIconProps } from "@core-nexus/ds";
import type { ReactElement } from "react";
import ARCHITECTS from "./nav/architects.txt?pixel";
import CORE_NEXUS from "./nav/core-nexus.txt?pixel";
import CYCLES from "./nav/cycles.txt?pixel";
import DASHBOARD from "./nav/dashboard.txt?pixel";
import DASHBOARD_A from "./nav/dashboard-a.txt?pixel";
import DASHBOARD_B from "./nav/dashboard-b.txt?pixel";
import DIRECTIVES from "./nav/directives.txt?pixel";
import IMPLANTS from "./nav/implants.txt?pixel";
import SIGILS from "./nav/sigils.txt?pixel";
import SPARKS from "./nav/sparks.txt?pixel";

/**
 * The navigation icons of Core Nexus: 16 x 16 grids in nav/*.txt (the Pixel
 * Forge format), a one-cell stroke and a one-cell margin. App icons, not
 * the design system's: they name the app's sections. Shown at 16 px in the
 * sidebar (one cell per pixel) and at twice that by default (empty
 * states), always by a whole factor.
 */

/** Dashboard: four panels, the small one solid. */
export const NAV_DASHBOARD: PixelIconDef = DASHBOARD;
/** Dashboard, variant A: a gauge. */
export const NAV_DASHBOARD_A: PixelIconDef = DASHBOARD_A;
/** Dashboard, variant B: a bar chart. */
export const NAV_DASHBOARD_B: PixelIconDef = DASHBOARD_B;
/** Architects: a bust. */
export const NAV_ARCHITECTS: PixelIconDef = ARCHITECTS;
/** Sparks: a four-point star and a sparkle. */
export const NAV_SPARKS: PixelIconDef = SPARKS;
/** Implants: a chip and its pins. */
export const NAV_IMPLANTS: PixelIconDef = IMPLANTS;
/** Sigils: a diamond with a solid core. */
export const NAV_SIGILS: PixelIconDef = SIGILS;
/** Directives: a flag on its pole (the YouTrack boards). */
export const NAV_DIRECTIVES: PixelIconDef = DIRECTIVES;
/** Cycles: a calendar page and its rings (the absences). */
export const NAV_CYCLES: PixelIconDef = CYCLES;
/** Core Nexus: a hub linked to four nodes. */
export const NAV_CORE_NEXUS: PixelIconDef = CORE_NEXUS;

/**
 * The props of a navigation icon: those of an SVG, with `cell`, the screen
 * pixels per grid cell (a whole number, default 2). Named `cell` like the
 * eye icon's, not `scale`, which is already an SVG attribute: any SVG
 * props fit, so the app can type its icons as SVG components.
 */
export type NavIconProps = Omit<PixelIconProps, "def" | "scale"> & { cell?: number };

function nav(def: PixelIconDef) {
  return function NavIcon({ cell = 2, ...rest }: NavIconProps): ReactElement {
    return <PixelIcon def={def} {...rest} scale={cell} />;
  };
}

export const DashboardIcon = nav(NAV_DASHBOARD);
export const DashboardIconA = nav(NAV_DASHBOARD_A);
export const DashboardIconB = nav(NAV_DASHBOARD_B);
export const ArchitectesIcon = nav(NAV_ARCHITECTS);
export const SparksIcon = nav(NAV_SPARKS);
export const ImplantsIcon = nav(NAV_IMPLANTS);
export const SigilsIcon = nav(NAV_SIGILS);
export const DirectivesIcon = nav(NAV_DIRECTIVES);
export const CyclesIcon = nav(NAV_CYCLES);
export const CoreNexusIcon = nav(NAV_CORE_NEXUS);
