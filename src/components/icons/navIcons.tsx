import { PixelIcon, type PixelIconDef, type PixelIconProps, pixelIconText } from "@core-nexus/ds";
import type { ReactElement } from "react";
import ARCHITECTS from "./nav/architects.txt?raw";
import CORE_NEXUS from "./nav/core-nexus.txt?raw";
import CYCLES from "./nav/cycles.txt?raw";
import DASHBOARD from "./nav/dashboard.txt?raw";
import DASHBOARD_A from "./nav/dashboard-a.txt?raw";
import DASHBOARD_B from "./nav/dashboard-b.txt?raw";
import DIRECTIVES from "./nav/directives.txt?raw";
import IMPLANTS from "./nav/implants.txt?raw";
import SIGILS from "./nav/sigils.txt?raw";
import SPARKS from "./nav/sparks.txt?raw";

/**
 * The navigation icons of Core Nexus: 16 x 16 grids in nav/*.txt (the Pixel
 * Forge format), a one-cell stroke and a one-cell margin. App icons, not
 * the design system's: they name the app's sections. Shown at 16 px in the
 * sidebar (one cell per pixel) and at twice that by default (empty
 * states), always by a whole factor.
 */

/** Dashboard: four panels, the small one solid. */
export const NAV_DASHBOARD: PixelIconDef = pixelIconText(DASHBOARD);
/** Dashboard, variant A: a gauge. */
export const NAV_DASHBOARD_A: PixelIconDef = pixelIconText(DASHBOARD_A);
/** Dashboard, variant B: a bar chart. */
export const NAV_DASHBOARD_B: PixelIconDef = pixelIconText(DASHBOARD_B);
/** Architects: a bust. */
export const NAV_ARCHITECTS: PixelIconDef = pixelIconText(ARCHITECTS);
/** Sparks: a four-point star and a sparkle. */
export const NAV_SPARKS: PixelIconDef = pixelIconText(SPARKS);
/** Implants: a chip and its pins. */
export const NAV_IMPLANTS: PixelIconDef = pixelIconText(IMPLANTS);
/** Sigils: a diamond with a solid core. */
export const NAV_SIGILS: PixelIconDef = pixelIconText(SIGILS);
/** Directives: a flag on its pole (the YouTrack boards). */
export const NAV_DIRECTIVES: PixelIconDef = pixelIconText(DIRECTIVES);
/** Cycles: a calendar page and its rings (the absences). */
export const NAV_CYCLES: PixelIconDef = pixelIconText(CYCLES);
/** Core Nexus: a hub linked to four nodes. */
export const NAV_CORE_NEXUS: PixelIconDef = pixelIconText(CORE_NEXUS);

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
