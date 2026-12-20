import { type Grid, litCells, type Point } from "./grid";

/**
 * The avatar format of the logo spec (FORMAT-logo-pixel.md): an 80 x 80
 * canvas, the 46 x 46 duck anchored at (17, 17), circles around the
 * centre (40, 40). A cell is measured from its centre: (x + 0.5, y + 0.5).
 */
export const AVATAR = {
  size: 80,
  center: 40,
  /** What a round avatar crops: the inscribed circle. */
  crop: 40,
  /** Nothing important leaves it. */
  safe: 38,
  /** The bare duck, decorations excluded. */
  duck: 26.24,
  /** Top-left corner of the duck, never moved. */
  anchor: 17,
  /** Side of the duck's grid. */
  duckSize: 46,
} as const;

export function isAvatar(g: Grid): boolean {
  return g.w === AVATAR.size && g.h === AVATAR.size;
}

/** Distance from the canvas centre to the centre of cell (x, y). */
export function cellRadius(x: number, y: number): number {
  return Math.hypot(x + 0.5 - AVATAR.center, y + 0.5 - AVATAR.center);
}

export type AvatarReport = {
  /** Lit cells. */
  lit: number;
  /** Largest cell radius; 0 for an empty grid. */
  rmax: number;
  /** Part of the enrichment ring used: rmax − 26.24, never below 0. */
  ringUsed: number;
  /** Ring available to decorations: 38 − 26.24 = 11.76 cells. */
  ringAvailable: number;
  /** Lit cells outside the safe zone (radius > 38), row by row. */
  outside: Point[];
};

/** What gen-80.py checks and prints, for an 80 x 80 grid. */
export function avatarReport(g: Grid): AvatarReport {
  const on = litCells(g);
  let rmax = 0;
  const outside: Point[] = [];
  for (const [x, y] of on) {
    const r = cellRadius(x, y);
    if (r > rmax) rmax = r;
    if (r > AVATAR.safe) outside.push([x, y]);
  }
  return {
    lit: on.length,
    rmax,
    ringUsed: Math.max(0, rmax - AVATAR.duck),
    ringAvailable: AVATAR.safe - AVATAR.duck,
    outside,
  };
}

/**
 * gen-80.py's closing line, to the character (French, like the script):
 * `<name> : <n> pixels allumés, rayon max <r>, anneau utilisé <a>`.
 */
export function gen80Line(name: string, r: AvatarReport): string {
  return `${name} : ${r.lit} pixels allumés, rayon max ${r.rmax.toFixed(2)}, anneau utilisé ${r.ringUsed.toFixed(1)}`;
}
