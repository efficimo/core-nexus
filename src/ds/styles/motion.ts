/**
 * Motion helpers. The rules live in tokens.css ("Motion"): durations in
 * ticks, hard steps, whole --px, opacity 0 or 1.
 */

import { flushSync } from "react-dom";
import { appliedPixelStyle, hatchLit as hatchLitOf } from "./pixel";
import { pxUnit } from "./tokens";

/** Re-exported: the motion helpers measure in --px. */
export { pxUnit };

/** One tick, in milliseconds. Keep in sync with --tick in tokens.css. */
export const TICK_MS = 50;

/** True when the user asks for reduced motion: changes are then instant. */
export function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Inversion: ink and paper swap for `ticks` ticks, then the element comes
 * back. `invert(1)` on a black and white surface is an exact swap.
 */
export function invertFlash(el: Element | null, ticks = 2): void {
  if (!el || typeof el.animate !== "function") return;
  el.animate([{ filter: "invert(1)" }, { filter: "invert(1)" }], {
    duration: Math.max(1, Math.round(ticks)) * TICK_MS,
  });
}

/**
 * Profile of the wave, from its leading edge backwards, one entry per --px
 * cell of the diagonal: a dithered front (25 / 50 / 75 %), a lit core, a
 * hatched body, then a dithered tail. `hatch` marks the cells drawn as hatch
 * lines rather than by density.
 */
const WAVE: ReadonlyArray<number | "hatch"> = [
  0.25,
  0.5,
  0.75,
  1,
  1,
  "hatch",
  "hatch",
  "hatch",
  "hatch",
  0.75,
  0.5,
  0.25,
];

/** 2 x 2 Bayer thresholds: 25, 50, 75 % light 1, 2, 3 cells of 4. */
const BAYER = [
  [0, 2],
  [3, 1],
];

export const WAVE_TICKS = 14;

/**
 * The `wave` prop of the components that play the action wave (Button, Log
 * lines…): `true` or undefined, the wave at its default length; a number,
 * its length in ticks; `false`, no feedback at all (not even the inversion
 * of reduced motion). Returns the length in ticks, or null for none.
 */
export type Wave = boolean | number;
export function resolveWave(wave: Wave | undefined): number | null {
  if (wave === false) return null;
  if (wave === true || wave === undefined) return WAVE_TICKS;
  return Math.max(2, Math.round(wave));
}

/** Plays the wave as resolved by {@link resolveWave}; nothing for `false`. */
export function playWave(el: Element | null, wave: Wave | undefined): void {
  const ticks = resolveWave(wave);
  if (ticks !== null) flash(el, ticks);
}

/**
 * Hatch wave, the feedback of an action (button click, validation, access
 * granted): a diagonal front sweeps the element from its top-left corner to
 * its bottom-right one. The front is pixel art, drawn on the --px grid: a
 * 25 / 50 / 75 dither, a lit core, a band of hatch, a dithered tail. It
 * inverts what it covers (difference blend: exact on black and white), stays
 * inside the element's stepped silhouette, and moves a whole number of cells
 * once per tick. `ticks` is its length: more ticks, a slower wave.
 * Under reduced motion it becomes a plain inversion flash: the one feedback
 * kept in that case.
 */
export function flash(el: Element | null, ticks = WAVE_TICKS): void {
  if (!el) return;
  if (reducedMotion()) {
    invertFlash(el, 2);
    return;
  }
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = pxUnit();
  const cols = Math.ceil(rect.width / px);
  const rows = Math.ceil(rect.height / px);
  const n = Math.max(2, Math.round(ticks));
  // The front travels the whole diagonal, plus the length of the wave so its
  // tail leaves too; whole cells per tick.
  const travel = cols + rows + WAVE.length;
  const stride = Math.max(1, Math.ceil(travel / n));

  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  canvas.setAttribute("aria-hidden", "true");
  const clip = getComputedStyle(el).clipPath;
  Object.assign(canvas.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${cols * px}px`,
    height: `${rows * px}px`,
    imageRendering: "pixelated",
    mixBlendMode: "difference",
    pointerEvents: "none",
    zIndex: "2147483647",
    clipPath: clip && clip !== "none" ? clip : "",
  });
  const g = canvas.getContext("2d");
  if (!g) return;
  g.fillStyle = "#fff";
  document.body.append(canvas);

  const style = appliedPixelStyle();
  const hatchLit = hatchLitOf(style.type, style.n, style.w);
  const draw = (front: number) => {
    g.clearRect(0, 0, cols, rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        // Distance behind the front, along the diagonal (x + y).
        const k = front - (x + y);
        if (k < 0 || k >= WAVE.length) continue;
        const v = WAVE[k];
        const lit =
          v === "hatch"
            ? hatchLit(x, y) // the configured hatch (type, spacing, thickness)
            : (BAYER[y % 2]![x % 2]! + 0.5) / 4 < v!;
        if (lit) g.fillRect(x, y, 1, 1);
      }
    }
  };

  let step = 0;
  draw(0);
  const timer = window.setInterval(() => {
    step += 1;
    const front = step * stride;
    if (front - WAVE.length > cols + rows) {
      window.clearInterval(timer);
      canvas.remove();
      return;
    }
    draw(front);
  }, TICK_MS);
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/**
 * Runs `update` (a React state change) inside a dither fade, outside the
 * router: the element to fade must carry `view-transition-name: main`.
 * Without the API, or under reduced motion, the change is instant.
 */
export function ditherTransition(update: () => void): void {
  const doc = document as ViewTransitionDocument;
  if (!doc.startViewTransition || reducedMotion()) {
    update();
    return;
  }
  doc.startViewTransition(() => flushSync(update));
}
