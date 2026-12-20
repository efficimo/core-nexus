/**
 * Core Nexus duck in strict pixel art, generated from the source grid
 * `duck-80.txt` (Pixel Architect project, logos/) cropped to its extent:
 * 46 x 46 cells, starting at (17, 17). One cell = one solid square; the
 * contiguous cells of a row are merged into a single rectangle.
 *
 * The "brain" is the scattered pattern inside the head: every lit cell that
 * does not touch the outline (columns 12 to 26, rows 4 to 15).
 *
 * Do not edit by hand: change the source grid and regenerate.
 */
export const DUCK_CELLS = 46;

/** The whole duck: outline and brain. */
export const DUCK_PATH =
  "M13 0h11v1h-11zM11 1h2v1h-2zM24 1h2v1h-2zM10 2h1v1h-1zM26 2h1v1h-1zM10 3h1v1h-1zM27 3h1v1h-1zM9 4h1v1h-1zM16 4h3v1h-3zM20 4h2v1h-2zM28 4h1v1h-1zM8 5h1v1h-1zM16 5h3v1h-3zM20 5h2v1h-2zM28 5h1v1h-1zM8 6h1v1h-1zM13 6h2v1h-2zM16 6h3v1h-3zM23 6h2v1h-2zM29 6h1v1h-1zM8 7h1v1h-1zM13 7h3v1h-3zM20 7h2v1h-2zM23 7h2v1h-2zM29 7h1v1h-1zM8 8h1v1h-1zM17 8h2v1h-2zM20 8h2v1h-2zM29 8h1v1h-1zM0 9h8v1h-8zM12 9h2v1h-2zM15 9h1v1h-1zM17 9h1v1h-1zM23 9h3v1h-3zM29 9h1v1h-1zM0 10h1v1h-1zM12 10h2v1h-2zM19 10h3v1h-3zM23 10h3v1h-3zM29 10h1v1h-1zM0 11h1v1h-1zM16 11h6v1h-6zM23 11h3v1h-3zM29 11h1v1h-1zM0 12h1v1h-1zM16 12h3v1h-3zM29 12h1v1h-1zM1 13h1v1h-1zM17 13h2v1h-2zM20 13h4v1h-4zM29 13h1v1h-1zM2 14h1v1h-1zM20 14h3v1h-3zM28 14h1v1h-1zM41 14h4v1h-4zM2 15h1v1h-1zM21 15h2v1h-2zM28 15h1v1h-1zM39 15h2v1h-2zM44 15h1v1h-1zM3 16h6v1h-6zM27 16h1v1h-1zM38 16h1v1h-1zM45 16h1v1h-1zM9 17h1v1h-1zM26 17h1v1h-1zM38 17h1v1h-1zM45 17h1v1h-1zM10 18h1v1h-1zM26 18h1v1h-1zM35 18h3v1h-3zM45 18h1v1h-1zM10 19h1v1h-1zM27 19h8v1h-8zM45 19h1v1h-1zM9 20h1v1h-1zM45 20h1v1h-1zM8 21h1v1h-1zM45 21h1v1h-1zM7 22h1v1h-1zM45 22h1v1h-1zM6 23h1v1h-1zM45 23h1v1h-1zM5 24h1v1h-1zM45 24h1v1h-1zM4 25h1v1h-1zM45 25h1v1h-1zM4 26h1v1h-1zM45 26h1v1h-1zM3 27h1v1h-1zM45 27h1v1h-1zM3 28h1v1h-1zM45 28h1v1h-1zM2 29h1v1h-1zM45 29h1v1h-1zM2 30h1v1h-1zM45 30h1v1h-1zM2 31h1v1h-1zM45 31h1v1h-1zM2 32h1v1h-1zM44 32h1v1h-1zM2 33h1v1h-1zM44 33h1v1h-1zM2 34h1v1h-1zM44 34h1v1h-1zM2 35h1v1h-1zM44 35h1v1h-1zM2 36h1v1h-1zM44 36h1v1h-1zM3 37h1v1h-1zM43 37h1v1h-1zM3 38h1v1h-1zM42 38h1v1h-1zM4 39h1v1h-1zM42 39h1v1h-1zM4 40h1v1h-1zM41 40h1v1h-1zM5 41h1v1h-1zM40 41h1v1h-1zM6 42h1v1h-1zM39 42h1v1h-1zM7 43h2v1h-2zM37 43h2v1h-2zM9 44h2v1h-2zM34 44h3v1h-3zM11 45h23v1h-23z";

/** The outline alone, without the brain. */
export const DUCK_OUTLINE_PATH =
  "M13 0h11v1h-11zM11 1h2v1h-2zM24 1h2v1h-2zM10 2h1v1h-1zM26 2h1v1h-1zM10 3h1v1h-1zM27 3h1v1h-1zM9 4h1v1h-1zM28 4h1v1h-1zM8 5h1v1h-1zM28 5h1v1h-1zM8 6h1v1h-1zM29 6h1v1h-1zM8 7h1v1h-1zM29 7h1v1h-1zM8 8h1v1h-1zM29 8h1v1h-1zM0 9h8v1h-8zM29 9h1v1h-1zM0 10h1v1h-1zM29 10h1v1h-1zM0 11h1v1h-1zM29 11h1v1h-1zM0 12h1v1h-1zM29 12h1v1h-1zM1 13h1v1h-1zM29 13h1v1h-1zM2 14h1v1h-1zM28 14h1v1h-1zM41 14h4v1h-4zM2 15h1v1h-1zM28 15h1v1h-1zM39 15h2v1h-2zM44 15h1v1h-1zM3 16h6v1h-6zM27 16h1v1h-1zM38 16h1v1h-1zM45 16h1v1h-1zM9 17h1v1h-1zM26 17h1v1h-1zM38 17h1v1h-1zM45 17h1v1h-1zM10 18h1v1h-1zM26 18h1v1h-1zM35 18h3v1h-3zM45 18h1v1h-1zM10 19h1v1h-1zM27 19h8v1h-8zM45 19h1v1h-1zM9 20h1v1h-1zM45 20h1v1h-1zM8 21h1v1h-1zM45 21h1v1h-1zM7 22h1v1h-1zM45 22h1v1h-1zM6 23h1v1h-1zM45 23h1v1h-1zM5 24h1v1h-1zM45 24h1v1h-1zM4 25h1v1h-1zM45 25h1v1h-1zM4 26h1v1h-1zM45 26h1v1h-1zM3 27h1v1h-1zM45 27h1v1h-1zM3 28h1v1h-1zM45 28h1v1h-1zM2 29h1v1h-1zM45 29h1v1h-1zM2 30h1v1h-1zM45 30h1v1h-1zM2 31h1v1h-1zM45 31h1v1h-1zM2 32h1v1h-1zM44 32h1v1h-1zM2 33h1v1h-1zM44 33h1v1h-1zM2 34h1v1h-1zM44 34h1v1h-1zM2 35h1v1h-1zM44 35h1v1h-1zM2 36h1v1h-1zM44 36h1v1h-1zM3 37h1v1h-1zM43 37h1v1h-1zM3 38h1v1h-1zM42 38h1v1h-1zM4 39h1v1h-1zM42 39h1v1h-1zM4 40h1v1h-1zM41 40h1v1h-1zM5 41h1v1h-1zM40 41h1v1h-1zM6 42h1v1h-1zM39 42h1v1h-1zM7 43h2v1h-2zM37 43h2v1h-2zM9 44h2v1h-2zM34 44h3v1h-3zM11 45h23v1h-23z";

/** Brain cells, [x, y], row by row (66 cells). */
export const DUCK_BRAIN: ReadonlyArray<readonly [number, number]> = [
  [16, 4],
  [17, 4],
  [18, 4],
  [20, 4],
  [21, 4],
  [16, 5],
  [17, 5],
  [18, 5],
  [20, 5],
  [21, 5],
  [13, 6],
  [14, 6],
  [16, 6],
  [17, 6],
  [18, 6],
  [23, 6],
  [24, 6],
  [13, 7],
  [14, 7],
  [15, 7],
  [20, 7],
  [21, 7],
  [23, 7],
  [24, 7],
  [17, 8],
  [18, 8],
  [20, 8],
  [21, 8],
  [12, 9],
  [13, 9],
  [15, 9],
  [17, 9],
  [23, 9],
  [24, 9],
  [25, 9],
  [12, 10],
  [13, 10],
  [19, 10],
  [20, 10],
  [21, 10],
  [23, 10],
  [24, 10],
  [25, 10],
  [16, 11],
  [17, 11],
  [18, 11],
  [19, 11],
  [20, 11],
  [21, 11],
  [23, 11],
  [24, 11],
  [25, 11],
  [16, 12],
  [17, 12],
  [18, 12],
  [17, 13],
  [18, 13],
  [20, 13],
  [21, 13],
  [22, 13],
  [23, 13],
  [20, 14],
  [21, 14],
  [22, 14],
  [21, 15],
  [22, 15],
];
