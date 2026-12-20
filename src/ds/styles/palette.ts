/**
 * The fills of the palette: the patterns a surface can take, all made of
 * ink and paper (tokens.css). One list for every component that accepts a
 * fill (Button, IconButton; Tag, Panel and cards next).
 * - "none": the surface's own ground (ink);
 * - "dither-25", "dither-50", "dither-75": the three grays;
 * - "hatch": the hatch of the theme;
 * - "cat-1" to "cat-8": the categorical families (seven hatch types, then
 *   the 50 % dither), to tell entities apart.
 * No solid paper: on a control, solid paper means "selected".
 */
export const PALETTE_FILLS = [
  "none",
  "dither-25",
  "dither-50",
  "dither-75",
  "hatch",
  "cat-1",
  "cat-2",
  "cat-3",
  "cat-4",
  "cat-5",
  "cat-6",
  "cat-7",
  "cat-8",
] as const;
export type PaletteFill = (typeof PALETTE_FILLS)[number];

/** The CSS `background` value of a fill; undefined for "none". */
export function paletteFill(fill: PaletteFill | undefined): string | undefined {
  return fill && fill !== "none" ? `var(--${fill})` : undefined;
}
