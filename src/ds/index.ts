/**
 * Core Nexus design system: the one entry point. The application imports
 * from "@core-nexus/ds" (and the CSS from "@core-nexus/ds/styles.css"), never
 * from a path inside. Nothing in src/ds imports from outside src/ds
 * (scripts/check-ds-boundary.mjs, run by `npm run check`).
 */
export * from "./components";
export { loadFonts } from "./styles/fonts";
export {
  CORNERS,
  type Corner,
  ditherTransition,
  flash,
  type Glint,
  invertFlash,
  pageHidden,
  pauseOffscreen,
  playGlint,
  playGlintProp,
  playWave,
  reducedMotion,
  resolveGlint,
  resolveWave,
  STAR,
  TICK_MS,
  useOffscreenPause,
  usePageHidden,
  WAVE_TICKS,
  type Wave,
  type WaveOptions,
} from "./styles/motion";
export { PALETTE_FILLS, type PaletteFill, paletteFill } from "./styles/palette";
export {
  clipPath,
  clipVars,
  fitRadius,
  HATCH_TYPES,
  type HatchType,
  PHOSPHORS,
  type Phosphor,
  PIXEL_DEFAULTS,
  PIXEL_LIMITS,
  type PixelStyle,
  px,
  SCANLINES,
  type ScanlineShape,
  scanlines,
  WAVE_STYLES,
  type WaveStyle,
} from "./styles/pixel";
export {
  type LoaderProps,
  PixelStyleProvider,
  type PixelTheme,
  RULE_DEFAULTS,
  type RuleStyle,
  useFrameVars,
  usePixelRadius,
  usePixelStyle,
} from "./styles/pixelStyle";
export { pxUnit, readNumber, readToken } from "./styles/tokens";
export { cx } from "./utils/cx";
