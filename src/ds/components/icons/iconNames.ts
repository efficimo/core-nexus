/**
 * The design system's pixel icons: one `.txt` grid each in assets/icons
 * (the Pixel Forge format: `#` lit, `.` off, one row per line), compiled
 * at build time (`?pixel`, vite.ts) and drawn by PixelIcon. To add one: draw it in Pixel
 * Forge (or by hand), save it there, add its name below.
 *
 * - 16 x 16 signs: warning (outline), error (filled, the mark cut out);
 * - 11 x 7 eyes: eye (open, solid pupil), eye-off (struck through);
 * - 5 x 5 control glyphs, in place of the Unicode signs whose shape depends
 *   on the font: cross, plus, minus, up, down, check, bang, diamond; and x,
 *   the smallest readable cross (3 x 3), for the close buttons;
 * - 7 x 7: star, a favourite (five points);
 * - 16 x 16: settings, a gear with eight teeth around a round hole.
 */
export const ICON_NAMES = [
  "warning",
  "error",
  "eye",
  "eye-off",
  "cross",
  "x",
  "plus",
  "minus",
  "up",
  "down",
  "check",
  "bang",
  "diamond",
  "star",
  "settings",
] as const;
export type IconName = (typeof ICON_NAMES)[number];
