/**
 * Core Nexus design system: the one entry point. The application imports
 * from "@core-nexus/ds" (and the CSS from "@core-nexus/ds/styles.css"), never
 * from a path inside. Nothing in src/ds imports from outside src/ds
 * (scripts/check-ds-boundary.mjs, run by `npm run check`).
 */
export * from "./components";
export { loadFonts } from "./styles/fonts";
export {
  ditherTransition,
  flash,
  invertFlash,
  playWave,
  reducedMotion,
  resolveWave,
  TICK_MS,
  WAVE_TICKS,
  type Wave,
} from "./styles/motion";
export {
  clipPath,
  clipVars,
  fitRadius,
  HATCH_TYPES,
  type HatchType,
  PIXEL_DEFAULTS,
  PIXEL_LIMITS,
  type PixelStyle,
  px,
} from "./styles/pixel";
export {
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
