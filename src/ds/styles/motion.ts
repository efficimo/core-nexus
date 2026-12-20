/**
 * Motion helpers. The rules live in tokens.css ("Motion"): durations in
 * ticks, hard steps, whole --px, opacity 0 or 1.
 */

import { type RefCallback, useCallback, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import STAR_TEXT from "../assets/sprites/star.txt?raw";
import { appliedPixelStyle, type HatchType, hatchLit as hatchLitOf, type WaveStyle } from "./pixel";
import { litCells, parseSprite, type Sprite } from "./sprite";
import { pxUnit } from "./tokens";

/** Re-exported: the motion helpers measure in --px. */
export { pxUnit };

/** One tick, in milliseconds. Keep in sync with --tick in tokens.css. */
export const TICK_MS = 50;

/* ── Out of sight, out of work ────────────────────────────────────────────
   The one place that pauses what nobody sees. CSS animations that never
   end (busy hatch, running rule, loader, blinking dots) pause while their
   element is off screen: one shared IntersectionObserver sets
   data-offscreen, global.css pauses every animation under it. Script
   animations (the wave, the typewriter, the countdown ring) skip their
   ticks while the page is hidden (document.hidden). */

let offscreen: IntersectionObserver | undefined;

/**
 * Pauses the CSS animations of `el` and of everything inside it while it is
 * off screen (data-offscreen). Returns the cleanup.
 */
export function pauseOffscreen(el: Element): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  offscreen ??= new IntersectionObserver((entries) => {
    for (const e of entries) e.target.toggleAttribute("data-offscreen", !e.isIntersecting);
  });
  offscreen.observe(el);
  return () => {
    offscreen?.unobserve(el);
    el.removeAttribute("data-offscreen");
  };
}

/**
 * A ref for an element whose CSS animation never ends: paused off screen
 * ({@link pauseOffscreen}). `active` false: nothing observed.
 */
export function useOffscreenPause<T extends Element>(active = true): RefCallback<T> {
  return useCallback((el: T | null) => (el && active ? pauseOffscreen(el) : undefined), [active]);
}

/** True while the page is hidden (another tab, minimised window). */
export function pageHidden(): boolean {
  return typeof document !== "undefined" && document.hidden;
}

function onVisibility(cb: () => void): () => void {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

/** {@link pageHidden}, as React state: a script animation pauses on it. */
export function usePageHidden(): boolean {
  return useSyncExternalStore(onVisibility, pageHidden, () => false);
}

/** True when the user asks for reduced motion: changes are then instant. */
export function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Inversion: ink and paper swap over the element (its silhouette) for
 * `ticks` ticks, then it comes back. Exact in every phosphor (see
 * {@link overlay}).
 */
export function invertFlash(el: Element | null, ticks = 2): () => void {
  if (!el) return NOOP;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return NOOP;
  const px = pxUnit();
  const box = {
    left: rect.left,
    top: rect.top,
    cols: Math.ceil(rect.width / px),
    rows: Math.ceil(rect.height / px),
  };
  const n = Math.max(1, Math.round(ticks));
  return overlay(el, box, getComputedStyle(el).clipPath, (tick, g) => {
    if (tick >= n) return false;
    g.fillRect(0, 0, box.cols, box.rows);
    return true;
  });
}

/** What the feedback helpers return when nothing plays. */
const NOOP = () => {};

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

/**
 * Default length of the wave, in ticks: two whole twinkle cycles of the
 * stars (8 ticks each), so every star crossing a button gets to sparkle.
 */
export const WAVE_TICKS = 16;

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

/**
 * Plays the wave as resolved by {@link resolveWave}; nothing for `false`.
 * Returns a function that stops it at once (see {@link flash}).
 */
export function playWave(el: Element | null, wave: Wave | undefined): () => void {
  const ticks = resolveWave(wave);
  return ticks === null ? NOOP : flash(el, ticks);
}

/** The star, 9 x 9, six frames (assets/sprites/star.txt). */
export const STAR: Sprite = parseSprite(STAR_TEXT);
const STAR_LIT = STAR.frames.map(litCells);
const STAR_HALF = Math.floor(STAR.width / 2);
/** Twinkle of a star in the wave: one frame per tick. */
const TWINKLE = [0, 1, 2, 3, 4, 3, 2, 1];
/** The brightest frame: the still star of reduced motion. */
const STAR_PEAK = 3;

/** A CSS colour as [r, g, b], read through a 2D context. */
function rgb(color: string): [number, number, number] {
  const g = document.createElement("canvas").getContext("2d");
  if (!g) return [0, 0, 0];
  g.fillStyle = color.trim() || "#000";
  const hex = String(g.fillStyle);
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return m
    ? [
        Number.parseInt(m[1] as string, 16),
        Number.parseInt(m[2] as string, 16),
        Number.parseInt(m[3] as string, 16),
      ]
    : [0, 0, 0];
}

const css = (c: [number, number, number]) => `rgb(${c[0]} ${c[1]} ${c[2]})`;

/**
 * Canvases laid over a box of the page, one canvas pixel per --px, that
 * swap ink and paper exactly where they are lit, whatever the phosphor.
 * With L the lighter of the two tokens and D the darker (read on the
 * element, so a local swap is followed), two layers:
 * - `difference` with L: L becomes black, D becomes L - D;
 * - `plus-lighter` with D: black becomes D, L - D becomes L.
 * So L and D trade places, channel by channel. With a black ink (white,
 * green, amber) the second layer adds nothing and is left out: the first
 * is the former single difference. `paint` is called once per tick on each
 * layer with the tick count and its 2D context, cleared and set to its
 * colour; it returns false when it is done. Returns the stop function.
 */
function overlay(
  el: Element,
  box: { left: number; top: number; cols: number; rows: number },
  clip: string,
  paint: (tick: number, g: CanvasRenderingContext2D) => boolean,
): () => void {
  const px = pxUnit();
  const style = getComputedStyle(el);
  const ink = rgb(style.getPropertyValue("--ink"));
  const paper = rgb(style.getPropertyValue("--paper"));
  const sum = (c: number[]) => c[0]! + c[1]! + c[2]!;
  const [light, dark] = sum(paper) >= sum(ink) ? [paper, ink] : [ink, paper];
  const layers: [string, [number, number, number]][] = [["difference", light]];
  if (sum(dark) > 0) layers.push(["plus-lighter", dark]);

  const contexts: CanvasRenderingContext2D[] = [];
  const canvases = layers.map(([blend, color]) => {
    const canvas = document.createElement("canvas");
    canvas.width = box.cols;
    canvas.height = box.rows;
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, {
      position: "fixed",
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.cols * px}px`,
      height: `${box.rows * px}px`,
      imageRendering: "pixelated",
      mixBlendMode: blend,
      pointerEvents: "none",
      zIndex: "2147483647",
      clipPath: clip && clip !== "none" ? clip : "",
    });
    const g = canvas.getContext("2d");
    if (g) {
      g.fillStyle = css(color);
      contexts.push(g);
    }
    return canvas;
  });
  if (contexts.length !== canvases.length) return NOOP;
  let tick = 0;
  let timer = 0;
  const stop = () => {
    window.clearInterval(timer);
    for (const c of canvases) c.remove();
  };
  const frame = () => {
    // Hidden page: the wave waits where it is (no paint nobody sees).
    if (pageHidden()) return;
    let more = true;
    for (const g of contexts) {
      g.clearRect(0, 0, box.cols, box.rows);
      more = paint(tick, g) && more;
    }
    if (!more) stop();
    tick += 1;
  };
  // In order: the difference layer first, the plus-lighter one over it.
  document.body.append(...canvases);
  frame();
  timer = window.setInterval(frame, TICK_MS);
  return stop;
}

/** Draws star frame `f` centred on cell (cx, cy) of the canvas. */
function drawStar(g: CanvasRenderingContext2D, f: number, cx: number, cy: number): void {
  for (const [x, y] of STAR_LIT[f] ?? []) {
    g.fillRect(cx - STAR_HALF + x, cy - STAR_HALF + y, 1, 1);
  }
}

/** Options of a wave, each one defaulting to the global style (PixelStyle). */
export type WaveOptions = {
  style?: WaveStyle;
  /** Stars: distance between two stars along the line, in --px. */
  step?: number;
  /** Stars: each star two frames ahead of the previous one. */
  stagger?: boolean;
};

/**
 * The action wave (button click, validation, access granted). Two styles,
 * from PixelStyle `waveStyle` unless `options.style` says otherwise:
 * - "stars" (default): a line of stars along the 45° front (bottom-left to
 *   top-right) crosses the element from left to right. Stars every
 *   `waveStarStep` --px along the line; each one loops on the frames
 *   0-1-2-3-4-3-2-1, one per tick, two frames ahead of the previous one
 *   (`waveStarStagger`), so the glint ripples along the line.
 * - "hatch": the former band, a 25 / 50 / 75 dither, a lit core, a band of
 *   hatch (`waveHatch`) and a dithered tail.
 * Both are drawn on the --px grid, invert what they cover (difference
 * blend), stay inside the element's stepped silhouette (its clip-path) and
 * move a whole number of cells per tick: the distance to travel (width +
 * height + the sprite or the band) divided by `ticks`, rounded up.
 * Under reduced motion nothing moves: the plain inversion flash, the one
 * feedback kept for every action whatever the wave style.
 * The wave is drawn where the element was when it started (a fixed
 * overlay): when the element may move under it (a scrolling list), keep the
 * returned function and call it to remove the wave at once.
 */
export function flash(
  el: Element | null,
  ticks = WAVE_TICKS,
  options: WaveOptions = {},
): () => void {
  if (!el) return NOOP;
  if (reducedMotion()) return invertFlash(el, 2);
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return NOOP;
  const px = pxUnit();
  const box = {
    left: rect.left,
    top: rect.top,
    cols: Math.ceil(rect.width / px),
    rows: Math.ceil(rect.height / px),
  };
  const clip = getComputedStyle(el).clipPath;
  const n = Math.max(2, Math.round(ticks));
  const global = appliedPixelStyle();
  const style = options.style ?? global.waveStyle;
  return style === "hatch"
    ? overlay(el, box, clip, hatchBand(box.cols, box.rows, n, global))
    : overlay(
        el,
        box,
        clip,
        starLine(box.cols, box.rows, n, {
          step: options.step ?? global.waveStarStep,
          stagger: options.stagger ?? global.waveStarStagger,
        }),
      );
}

/** The "stars" wave: the painter of {@link overlay}. */
function starLine(
  cols: number,
  rows: number,
  ticks: number,
  { step, stagger }: { step: number; stagger: boolean },
): (tick: number, g: CanvasRenderingContext2D) => boolean {
  // Stars sit on cells: `step` along the 45° line is step / √2 on each axis.
  const s = Math.max(1, Math.round(step / Math.SQRT2));
  // The line is x + y = front. It starts where the first star's edge
  // touches the top-left cell, and ends when the last star has left on the
  // bottom-right: the element's width + height + one sprite.
  const start = -STAR_HALF;
  const end = cols + rows + STAR_HALF;
  const stride = Math.max(1, Math.ceil((end - start) / ticks));
  const reach = Math.ceil((cols + rows + STAR.width) / s) + 1;
  return (tick, g) => {
    const front = start + tick * stride;
    if (front > end) return false;
    const mid = Math.floor(front / 2);
    for (let j = -reach; j <= reach; j++) {
      const cx = mid + j * s;
      const cy = front - cx;
      if (cx < -STAR_HALF || cy < -STAR_HALF || cx > cols + STAR_HALF || cy > rows + STAR_HALF) {
        continue;
      }
      const phase = tick + (stagger ? 2 * j : 0);
      drawStar(g, TWINKLE[((phase % 8) + 8) % 8] as number, cx, cy);
    }
    return true;
  };
}

/** The "hatch" wave: the painter of {@link overlay}. */
function hatchBand(
  cols: number,
  rows: number,
  ticks: number,
  style: { waveHatch: HatchType; n: number; w: number },
): (tick: number, g: CanvasRenderingContext2D) => boolean {
  // The front travels the whole diagonal, plus the length of the band so its
  // tail leaves too; whole cells per tick.
  const travel = cols + rows + WAVE.length;
  const stride = Math.max(1, Math.ceil(travel / ticks));
  // The band has its own hatch type (waveHatch, "dash" by default), with the
  // global spacing and thickness.
  const hatchLit = hatchLitOf(style.waveHatch, style.n, style.w);
  return (tick, g) => {
    const front = tick * stride;
    if (front - WAVE.length > cols + rows) return false;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        // Distance behind the front, along the diagonal (x + y).
        const k = front - (x + y);
        if (k < 0 || k >= WAVE.length) continue;
        const v = WAVE[k];
        const lit =
          v === "hatch"
            ? hatchLit(x, y) // the wave hatch (waveHatch, spacing, thickness)
            : (BAYER[y % 2]![x % 2]! + 0.5) / 4 < v!;
        if (lit) g.fillRect(x, y, 1, 1);
      }
    }
    return true;
  };
}

/** Corner of an element, for the glint. */
export const CORNERS = ["tr", "tl", "br", "bl"] as const;
export type Corner = (typeof CORNERS)[number];

/**
 * The `glint` prop (Button, IconButton, DataGrid and DataList rows):
 * `true`, the glint on the top-right corner; a corner, on that one; `false`
 * or undefined, none.
 */
export type Glint = boolean | Corner;
export function resolveGlint(glint: Glint | undefined): Corner | null {
  if (!glint) return null;
  return glint === true ? "tr" : glint;
}

/**
 * Glint: one star on a corner of the element, astride it, playing its six
 * frames once (0 to 5), one per tick. Unlike the wave it is not clipped by
 * the element: it overflows the frame. Inverts what it covers. Under
 * reduced motion, the still star (frame 3) for two ticks. Returns the stop
 * function.
 */
export function playGlint(
  el: Element | null,
  { corner = "tr" }: { corner?: Corner } = {},
): () => void {
  if (!el) return NOOP;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return NOOP;
  const px = pxUnit();
  const cols = Math.ceil(rect.width / px);
  const rows = Math.ceil(rect.height / px);
  // The corner cell of the element, then the sprite centred on it.
  const cx = corner === "tr" || corner === "br" ? cols - 1 : 0;
  const cy = corner === "br" || corner === "bl" ? rows - 1 : 0;
  const box = {
    left: rect.left + (cx - STAR_HALF) * px,
    top: rect.top + (cy - STAR_HALF) * px,
    cols: STAR.width,
    rows: STAR.height,
  };
  const still = reducedMotion();
  return overlay(el, box, "none", (tick, g) => {
    if (still) {
      if (tick >= 2) return false;
      drawStar(g, STAR_PEAK, STAR_HALF, STAR_HALF);
      return true;
    }
    if (tick >= STAR.frames.length) return false;
    drawStar(g, tick, STAR_HALF, STAR_HALF);
    return true;
  });
}

/** Plays the glint as resolved by {@link resolveGlint}; nothing for `false`. */
export function playGlintProp(el: Element | null, glint: Glint | undefined): () => void {
  const corner = resolveGlint(glint);
  return corner === null ? NOOP : playGlint(el, { corner });
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/**
 * Runs `update` (a React state change) inside a dither fade, outside the
 * router: the element to fade must carry `view-transition-name: main`;
 * `whole`, the whole page fades (a change of phosphor). Without the API,
 * or under reduced motion, the change is instant.
 */
export function ditherTransition(update: () => void, { whole = false } = {}): void {
  const doc = document as ViewTransitionDocument;
  if (!doc.startViewTransition || reducedMotion()) {
    update();
    return;
  }
  const root = document.documentElement;
  if (whole) root.dataset.fade = "whole";
  const t = doc.startViewTransition(() => flushSync(update));
  if (whole) t.finished.finally(() => delete root.dataset.fade);
}
