import type { ReactElement } from "react";
import { PixelIcon, type PixelIconProps } from "./PixelIcon";
import { type PixelIconDef, pixelIcon } from "./pixelIcon";

/**
 * The navigation icons: 16 x 16 pixel grids, one-cell stroke, a one-cell
 * margin. Drawn on the Pixel Forge's 16 format; the grids are the source.
 * Shown at 16 px in the sidebar (one cell per pixel) and at twice that
 * by default (empty states), always by a whole factor.
 */

/** Dashboard: four panels, the small one solid. */
export const NAV_DASHBOARD: PixelIconDef = pixelIcon([
  "................",
  ".######..######.",
  ".#....#..######.",
  ".#....#..######.",
  ".#....#..######.",
  ".#....#..######.",
  ".#....#.........",
  ".#....#..######.",
  ".######..#....#.",
  ".........#....#.",
  ".######..#....#.",
  ".#....#..#....#.",
  ".#....#..#....#.",
  ".#....#..#....#.",
  ".######..######.",
  "................",
]);

/** Dashboard, variant A: a gauge. */
export const NAV_DASHBOARD_A: PixelIconDef = pixelIcon([
  "................",
  "................",
  "................",
  "......####......",
  "....##....##....",
  "...#........#...",
  "..#.......#..#..",
  "..#......#...#..",
  ".#......#.....#.",
  ".#.....#......#.",
  ".#....##......#.",
  ".#....##......#.",
  ".##############.",
  "................",
  "................",
  "................",
]);

/** Dashboard, variant B: a bar chart. */
export const NAV_DASHBOARD_B: PixelIconDef = pixelIcon([
  "................",
  ".#..............",
  ".#..............",
  ".#..............",
  ".#.....###......",
  ".#.....###......",
  ".#.....###.###..",
  ".#.....###.###..",
  ".#.###.###.###..",
  ".#.###.###.###..",
  ".#.###.###.###..",
  ".#.###.###.###..",
  ".#.###.###.###..",
  ".#..............",
  ".##############.",
  "................",
]);

/** Architects: a bust. */
export const NAV_ARCHITECTS: PixelIconDef = pixelIcon([
  "................",
  "......####......",
  ".....#....#.....",
  "....#......#....",
  "....#......#....",
  "....#......#....",
  "....#......#....",
  ".....#....#.....",
  "......####......",
  "................",
  ".....######.....",
  "....#......#....",
  "...#........#...",
  "..#..........#..",
  "..############..",
  "................",
]);

/** Sparks: a four-point star and a sparkle. */
export const NAV_SPARKS: PixelIconDef = pixelIcon([
  "................",
  "............#...",
  ".......#...###..",
  ".......#....#...",
  ".......#........",
  ".......#........",
  "......###.......",
  ".....#####......",
  ".#############..",
  ".....#####......",
  "......###.......",
  ".......#........",
  ".......#........",
  ".......#........",
  ".......#........",
  "................",
]);

/** Implants: a chip and its pins. */
export const NAV_IMPLANTS: PixelIconDef = pixelIcon([
  "................",
  "....#.#..#.#....",
  "....#.#..#.#....",
  "...##########...",
  ".###........###.",
  "...#........#...",
  ".###..####..###.",
  "...#..####..#...",
  "...#..####..#...",
  ".###..####..###.",
  "...#........#...",
  ".###........###.",
  "...##########...",
  "....#.#..#.#....",
  "....#.#..#.#....",
  "................",
]);

/** Sigils: a diamond with a solid core. */
export const NAV_SIGILS: PixelIconDef = pixelIcon([
  "................",
  "................",
  ".......##.......",
  "......#..#......",
  ".....#....#.....",
  "....#......#....",
  "...#...##...#...",
  "..#...####...#..",
  "..#...####...#..",
  "...#...##...#...",
  "....#......#....",
  ".....#....#.....",
  "......#..#......",
  ".......##.......",
  "................",
  "................",
]);

/** Directives (missions): a swallowtail flag. */
export const NAV_DIRECTIVES: PixelIconDef = pixelIcon([
  "................",
  "..#.............",
  "..############..",
  "..############..",
  "..###########...",
  "..##########....",
  "..###########...",
  "..############..",
  "..############..",
  "..#.............",
  "..#.............",
  "..#.............",
  "..#.............",
  "..#.............",
  ".###............",
  "................",
]);

/** Core Nexus: a hub linked to four nodes. */
export const NAV_CORE_NEXUS: PixelIconDef = pixelIcon([
  "................",
  ".###........###.",
  ".#.#........#.#.",
  ".###........###.",
  "....#......#....",
  ".....#....#.....",
  "......####......",
  "......####......",
  "......####......",
  "......####......",
  ".....#....#.....",
  "....#......#....",
  ".###........###.",
  ".#.#........#.#.",
  ".###........###.",
  "................",
]);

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

export const CoreNexusIcon = nav(NAV_CORE_NEXUS);
