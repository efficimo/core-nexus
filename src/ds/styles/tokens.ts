/**
 * Readers of the CSS tokens on the root, for imperative code only: event
 * handlers, effects, animations. Never call them while rendering: a render
 * reads the style from the context (`usePixelStyle`, pixelStyle.tsx), which
 * re-renders on change and costs no style recalculation.
 */

/** A token of the root, trimmed; "" without a DOM or when unset. */
export function readToken(name: string, root?: Element): string {
  if (typeof document === "undefined") return "";
  return getComputedStyle(root ?? document.documentElement)
    .getPropertyValue(name)
    .trim();
}

/** A token of the root as a number, or `fallback`. */
export function readNumber(name: string, fallback: number, root?: Element): number {
  const v = Number.parseFloat(readToken(name, root));
  return Number.isFinite(v) ? v : fallback;
}

/** Size of one --px, in CSS pixels. */
export function pxUnit(): number {
  const v = readNumber("--px", 4);
  return v > 0 ? v : 4;
}
