/**
 * The four phosphors: `paper` is what is lit (text, strokes, hatch lines),
 * `ink` the ground. Every pair is above 7:1 (WCAG AAA): white 21, green
 * 15.6, amber 11.5, paper 14.5.
 *
 * A pure module, without import: vite.config.ts reads it too, to write the
 * boot script of index.html (the stored phosphor before the first render).
 */
export const PHOSPHORS = {
  white: { paper: "#ffffff", ink: "#000000" },
  green: { paper: "#33ff66", ink: "#000000" },
  amber: { paper: "#ffb000", ink: "#000000" },
  paper: { paper: "#1a1a1a", ink: "#f2ead8" },
} as const;
export type Phosphor = keyof typeof PHOSPHORS;
