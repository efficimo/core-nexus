import { gridPath, type PixelCursor, pixelCursor } from "../components/icons/pixelIcon";
import { PHOSPHORS, type Phosphor } from "./phosphors";

export { PHOSPHORS, type Phosphor };

/**
 * Black-and-white pixel style engine: stepped corners and hatches.
 *
 * `clip-path: polygon()` cannot loop, and the number of vertices of a
 * stepped corner depends on the radius: the silhouette is therefore computed
 * here, once, then set as CSS variables on `document.documentElement`.
 * Components only have to read `--clip-out`, `--clip-in` and `--hatch`.
 *
 * All lengths are expressed in multiples of `--px`, never in CSS pixels:
 * changing `--px` scales everything without recomputation.
 */

export const HATCH_TYPES = {
  diag: "╱",
  anti: "╲",
  h: "═",
  v: "║",
  cross: "╳",
  grid: "╬",
  dash: "┄",
} as const;

export type HatchType = keyof typeof HATCH_TYPES;

export type PixelStyle = {
  /** Pixel steps per corner; 0 = right angle. */
  r: number;
  /** One hatch line every `n` pixels. */
  n: number;
  /** Hatch line thickness, in pixels. */
  w: number;
  type: HatchType;
  /**
   * Hatch type of the hatched band of the wave (the click feedback, see
   * motion.ts), with the spacing `n` and thickness `w` above. "dash" by
   * default, the pattern of --cat-7: the band reads apart from the still
   * hatch of what is locked.
   */
  waveHatch: HatchType;
  /**
   * The action wave (motion.ts): "stars" (default), a line of twinkling
   * stars along the 45° front that crosses the element; "hatch", the former
   * dithered band with its hatch (`waveHatch`).
   */
  waveStyle: WaveStyle;
  /** Distance between two stars along the line, in --px (default 12). */
  waveStarStep: number;
  /**
   * Each star two frames ahead of the previous one, so the glint ripples
   * along the line (default); `false`: all the stars in phase.
   */
  waveStarStagger: boolean;
  /**
   * The phosphor: the values of --paper (what is lit) and --ink (the
   * ground). Still one bit: one ink, one paper, nothing else changes.
   * "white" (default), "green" (P1), "amber" (P3), "paper" (dark on cream).
   */
  phosphor: Phosphor;
};

export const WAVE_STYLES = ["stars", "hatch"] as const;
export type WaveStyle = (typeof WAVE_STYLES)[number];

export const PIXEL_LIMITS = { r: [0, 6], n: [2, 12], w: [1, 4], waveStarStep: [4, 32] } as const;

// One line every 6 pixels: one line out of two of the former 1 / 3, which
// read too tight. Still and scrolling hatches now share this spacing.
export const PIXEL_DEFAULTS: PixelStyle = {
  r: 2,
  n: 6,
  w: 1,
  type: "diag",
  waveHatch: "dash",
  waveStyle: "stars",
  waveStarStep: 12,
  waveStarStagger: true,
  phosphor: "white",
};

/**
 * Order of the patterns of the categorical families `--cat-1` to `--cat-8`.
 * Like the old hues, the order is the mechanism: slots are assigned from
 * 1 to 8 and never recycled.
 */
export const CAT_PATTERNS: HatchType[] = ["diag", "anti", "h", "v", "cross", "grid", "dash"];

/** `k` pixels of the grid, as a CSS length: `calc(k * var(--px))`. */
export const px = (k: number): string => `calc(${k} * var(--px))`;
const u = px;
const far = (k: number) => `calc(100% - ${k} * var(--px))`;

/** Horizontal inset of each row of the corner, top to bottom. */
export function profile(r: number): number[] {
  return Array.from({ length: r }, (_, y) => r - Math.floor(Math.sqrt(r * r - (r - y) ** 2)));
}

/** Vertices of the top-left corner, from the left edge to the top edge, offset by `d` pixels. */
export function stairs(r: number, d: number): [number, number][] {
  const p = profile(r);
  const pts: [number, number][] = [];
  let prev = 0;
  for (let y = r - 1; y >= 0; y--) {
    const step = p[y] ?? 0;
    pts.push([prev + d, y + 1 + d], [step + d, y + 1 + d]);
    prev = step;
  }
  pts.push([prev + d, d]);
  return pts;
}

/** Full silhouette: the four corners by symmetry of the top-left corner. */
export function polygon(r: number, d: number): string {
  const tl = stairs(r, d);
  const rev = [...tl].reverse();
  const pts = [
    ...tl.map(([x, y]) => [u(x), u(y)]),
    ...rev.map(([x, y]) => [far(x), u(y)]),
    ...tl.map(([x, y]) => [far(x), far(y)]),
    ...rev.map(([x, y]) => [u(x), far(y)]),
  ];
  return `polygon(${pts.map((p) => p.join(" ")).join(", ")})`;
}

type Cell = (x: number, y: number) => boolean;

const mod = (a: number, m: number) => ((a % m) + m) % m;

/**
 * A hatch type: which pixels of the tile are lit (`n` = spacing, `w` =
 * thickness, in pixels), the tile size in pixels, and the one-pixel step
 * that scrolls it (`busy`). The step is chosen so every line moves: a
 * horizontal step would leave horizontal lines still.
 */
const HATCH_SHAPES: Record<
  HatchType,
  (n: number, w: number) => { lit: Cell; tile: number; step: [number, number] }
> = {
  diag: (n, w) => ({ lit: (x, y) => mod(x + y, n) < w, tile: n, step: [1, 0] }),
  anti: (n, w) => ({ lit: (x, y) => mod(x - y, n) < w, tile: n, step: [1, 0] }),
  h: (n, w) => ({ lit: (_x, y) => mod(y, n) < w, tile: n, step: [0, 1] }),
  v: (n, w) => ({ lit: (x) => mod(x, n) < w, tile: n, step: [1, 0] }),
  cross: (n, w) => ({
    lit: (x, y) => mod(x + y, n) < w || mod(x - y, n) < w,
    tile: n,
    step: [1, 0],
  }),
  grid: (n, w) => ({ lit: (x, y) => mod(x, n) < w || mod(y, n) < w, tile: n, step: [1, 1] }),
  // Diagonals cut into dashes: two lit lengths out of three.
  dash: (n, w) => ({
    lit: (x, y) => mod(x + y, n) < w && mod(x - y, 3 * n) < 2 * n,
    tile: 3 * n,
    step: [1, 0],
  }),
};

/**
 * One tile of a hatch, drawn pixel by pixel in SVG: `--paper` lines on
 * `--ink`, square, `tile` pixels wide. It joins itself exactly on every side,
 * so the repeated hatch has no seam, still or scrolling. Each lit run of a
 * row is one rectangle; crispEdges, no anti-aliasing.
 */
export function hatchTile(
  type: HatchType,
  n: number,
  w: number,
  colors: { ink: string; paper: string } = PHOSPHORS.white,
): { svg: string; tile: number } {
  const { lit, tile } = HATCH_SHAPES[type](n, w);
  const rects: string[] = [];
  for (let y = 0; y < tile; y++) {
    let x = 0;
    while (x < tile) {
      if (!lit(x, y)) {
        x++;
        continue;
      }
      const start = x;
      while (x < tile && lit(x, y)) x++;
      rects.push(`<rect x="${start}" y="${y}" width="${x - start}" height="1"/>`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tile} ${tile}" shape-rendering="crispEdges"><rect width="${tile}" height="${tile}" fill="${colors.ink}"/><g fill="${colors.paper}">${rects.join("")}</g></svg>`;
  return { svg, tile };
}

/**
 * A hatch as one `background` layer: the tile, repeated from the top-left
 * corner, sized in --px. Use in `background`, not `background-image`.
 */
export function hatch(
  type: HatchType,
  n: number,
  w: number,
  colors: { ink: string; paper: string } = PHOSPHORS.white,
): string {
  const { svg, tile } = hatchTile(type, n, w, colors);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${u(tile)} ${u(tile)} repeat`;
}

/** The shape of the scanlines: which colour, how many --px rows per line, the dash. */
export type ScanlineShape = {
  /** `ink` dims the page (the backdrop); `paper` lit dashes over it. */
  color: "ink" | "paper";
  /** One line every `every` --px rows. */
  every: number;
  /** Dash: --px lit, --px off; the next line shifted by half a period. */
  dash: readonly [number, number];
};

/**
 * The backdrop of Dialog and Drawer: in the ground colour, it turns off a
 * share of the page's lit pixels rather than lighting new ones, so the page
 * steps back without getting busier. Dashes 4 on, 2 off, one row in three,
 * each line shifted by 3 (bricks): about a fifth of the page turned off,
 * text still readable through it (Design System/Scanlines compares).
 */
export const SCANLINES: ScanlineShape = { color: "ink", every: 3, dash: [4, 2] };

/**
 * The scanlines as one `background` layer: an SVG tile of two lines, the
 * second shifted by half a period, drawn in one colour of the phosphor,
 * transparent elsewhere (an SVG image cannot read --ink).
 */
export function scanlines(
  colors: { ink: string; paper: string } = PHOSPHORS.white,
  shape: ScanlineShape = SCANLINES,
): string {
  const [on, off] = shape.dash;
  const w = on + off;
  const h = shape.every * 2;
  const shift = Math.floor(w / 2);
  const rects: string[] = [];
  for (const [y, x0] of [
    [0, 0],
    [shape.every, shift],
  ] as const) {
    // The dash, wrapped at the tile's edge: one or two rectangles.
    const first = Math.min(on, w - x0);
    rects.push(`<rect x="${x0}" y="${y}" width="${first}" height="1"/>`);
    if (first < on) rects.push(`<rect x="0" y="${y}" width="${on - first}" height="1"/>`);
  }
  const fill = shape.color === "ink" ? colors.ink : colors.paper;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"><g fill="${fill}">${rects.join("")}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${u(w)} ${u(h)} repeat`;
}

/* ── Cursors in the phosphor ──────────────────────────────────────────── */

// The pixel cursors as text grids (assets/cursors/*.txt, read by
// pixelCursor(): `#` ink, `o` paper, `.` transparent, after a `hotspot x y`
// line). The SVG files next to them are drawn in white; another phosphor
// redraws them here.
const CURSOR_GRIDS = import.meta.glob<string>("../assets/cursors/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});

function cursorSvg(
  cursor: PixelCursor,
  colors: { ink: string; paper: string },
  scale: number,
): string {
  const { w, h } = cursor.ink;
  const layers = [
    [cursor.ink, colors.ink],
    [cursor.paper, colors.paper],
  ] as const;
  const paths = layers.map(([def, fill]) => `<path fill="${fill}" d="${gridPath(def.rows)}"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${paths.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Sets the --cursor-* tokens to cursors drawn in the phosphor, through a
 * style element: `:root:not(.cursor-system)` outside forced colors, so the
 * system cursors (Storybook switch, forced colors) still win. White: the
 * rule is removed, the SVG files of tokens.css serve.
 */
function applyCursors(colors: { ink: string; paper: string }): void {
  if (typeof document === "undefined") return;
  const id = "pixel-cursors";
  let el = document.getElementById(id);
  if (colors === PHOSPHORS.white) {
    el?.remove();
    return;
  }
  const decls: string[] = [];
  for (const [path, text] of Object.entries(CURSOR_GRIDS)) {
    const name = path
      .split("/")
      .pop()
      ?.replace(/\.txt$/, "");
    if (!name) continue;
    const cursor = pixelCursor(text);
    const [x, y] = cursor.hotspot;
    decls.push(
      `--cursor-${name}: image-set(${cursorSvg(cursor, colors, 1)} 1x, ${cursorSvg(cursor, colors, 2)} 2x) ${x} ${y}, ${name};`,
    );
  }
  if (!el) {
    el = document.createElement("style");
    el.id = id;
    document.head.append(el);
  }
  el.textContent = `@media not (forced-colors: active) { :root:not(.cursor-system), :root:not(.cursor-system) [data-phosphor] { ${decls.join(" ")} } }`;
}

/** Lit cells of a hatch, in --px from the element's corner: the same lines as its tile. */
export function hatchLit(type: HatchType, n: number, w: number): (x: number, y: number) => boolean {
  return HATCH_SHAPES[type](n, w).lit;
}

// The style last applied to the document: imperative code (the hatch wave)
// draws with it, without reading CSS.
let documentStyle: PixelStyle = PIXEL_DEFAULTS;

/** The pixel style currently applied to the document (radius, hatch). */
export function appliedPixelStyle(): PixelStyle {
  return documentStyle;
}

/** Scroll of a hatch: its tile size and its one-pixel step, for `busy`. */
export function hatchScroll(type: HatchType, n: number): { tile: number; step: [number, number] } {
  const { tile, step } = HATCH_SHAPES[type](n, 1);
  return { tile, step };
}

const clamp = (v: number, [lo, hi]: readonly [number, number]) =>
  Math.max(lo, Math.min(hi, Math.trunc(v)));

/** Clamps a setting to its bounds; keeps at least one empty pixel between two lines. */
export function normalize(style: Partial<PixelStyle>): PixelStyle {
  const s = { ...PIXEL_DEFAULTS, ...style };
  const r = clamp(s.r, PIXEL_LIMITS.r);
  const n = clamp(s.n, PIXEL_LIMITS.n);
  const w = Math.min(clamp(s.w, PIXEL_LIMITS.w), n - 1);
  const type = s.type in HATCH_TYPES ? s.type : PIXEL_DEFAULTS.type;
  const waveHatch = s.waveHatch in HATCH_TYPES ? s.waveHatch : PIXEL_DEFAULTS.waveHatch;
  const waveStyle = WAVE_STYLES.includes(s.waveStyle) ? s.waveStyle : PIXEL_DEFAULTS.waveStyle;
  const waveStarStep = clamp(s.waveStarStep, PIXEL_LIMITS.waveStarStep);
  const waveStarStagger = Boolean(s.waveStarStagger);
  const phosphor = s.phosphor in PHOSPHORS ? s.phosphor : PIXEL_DEFAULTS.phosphor;
  return { r, n, w, type, waveHatch, waveStyle, waveStarStep, waveStarStagger, phosphor };
}

/**
 * Sets the style variables on the root. Called once at application startup,
 * and on every setting change in Storybook.
 */
export function applyPixelStyle(
  style: Partial<PixelStyle> = {},
  root: HTMLElement = document.documentElement,
  /** Explicit ink and paper instead of the phosphor's (a local swap). */
  custom?: { ink: string; paper: string },
): PixelStyle {
  const s = normalize(style);
  if (root === document.documentElement) documentStyle = s;
  const st = root.style;
  // The phosphor: the two tokens, and the hatch tiles drawn in them (an SVG
  // image cannot read a CSS variable, so its colours are written in).
  const colors = custom ?? PHOSPHORS[s.phosphor];
  if (root !== document.documentElement) root.dataset.phosphor = custom ? "custom" : s.phosphor;
  st.setProperty("--ink", colors.ink);
  st.setProperty("--paper", colors.paper);
  if (root === document.documentElement) applyCursors(colors);
  st.setProperty("--r", String(s.r));
  for (const [k, v] of Object.entries(clipVars(s.r))) st.setProperty(k, v);
  st.setProperty("--hatch-n", String(s.n));
  st.setProperty("--hatch-w", String(s.w));
  st.setProperty("--hatch", hatch(s.type, s.n, s.w, colors));
  st.setProperty("--scanlines", scanlines(colors));
  // The scrolling hatch (busy) has the same spacing as the still one. Its
  // tile is whole, so it loops without a seam.
  st.setProperty("--hatch-busy", hatch(s.type, s.n, s.w, colors));
  const scroll = hatchScroll(s.type, s.n);
  st.setProperty("--hatch-tile", String(scroll.tile));
  st.setProperty("--hatch-step-x", String(scroll.step[0]));
  st.setProperty("--hatch-step-y", String(scroll.step[1]));
  CAT_PATTERNS.forEach((type, i) => {
    st.setProperty(`--cat-${i + 1}`, hatch(type, s.n, s.w, colors));
  });
  return s;
}

/**
 * Silhouette of radius `r`, set `inset` pixels inside the element: 0 is the
 * outer edge, 1 the inner edge of a one --px stroke, 2 one pixel further
 * (the track of a progress bar). A right angle (r = 0) is a plain inset.
 */
export function clipPath(r: number, inset = 0): string {
  const k = clamp(r, PIXEL_LIMITS.r);
  if (k) return polygon(k, inset);
  return inset ? `inset(${px(inset)})` : "none";
}

/**
 * Variables of a frame of radius `r` (outer silhouette and inner one, inside
 * the stroke), to set in `style` or on the root.
 */
export function clipVars(r: number): Record<FrameVar, string> {
  return {
    "--clip-out": clipPath(r, 0),
    "--clip-in": clipPath(r, 1),
    "--dots-stroke": dotsStroke(r),
  };
}

/** The variables a frame of a given radius sets: its silhouettes and its dotted stroke. */
export type FrameVar = "--clip-out" | "--clip-in" | "--dots-stroke";

/**
 * Stroke cells of the top-left corner of a frame of radius `k`, in --px
 * from the corner, inside its (k + 1) square box: the cells between the
 * outer silhouette and the inner one (offset by one --px). Beyond the box,
 * the stroke is the straight sides.
 */
export function cornerCells(k: number): [number, number][] {
  const p = profile(k);
  const cells: [number, number][] = [];
  for (let y = 0; y <= k; y++) {
    const outer = y < k ? (p[y] ?? 0) : 0;
    const inner = y === 0 ? Number.POSITIVE_INFINITY : (p[y - 1] ?? 0) + 1;
    for (let x = outer; x <= k; x++) if (y === 0 || x < inner) cells.push([x, y]);
  }
  return cells;
}

/**
 * The dotted stroke of a disabled frame, as `background` layers (for
 * `--stroke`). One cell out of two along the stroke, the same cadence all
 * around, and the four corners identical by symmetry, whatever the size of
 * the element (often not a whole number of --px: a button follows its
 * label).
 *
 * A single checker anchored at the top-left corner cannot do that: the right
 * and bottom sides are drawn from the far edge, so their phase depended on
 * the width and height. Here every piece takes its phase from its own
 * corner. In each corner box ((r + 1) --px square) the stroke cells
 * alternate along the curve, lit where it meets the sides; each side is cut in two halves, dashed from
 * its corner, starting on a gap. Where a side holds an even number of cells,
 * strict alternation cannot reach both corners on a dot: the defect (one
 * cell of gap more, at most a fraction of a cell more on a fractional size)
 * falls in the middle of the side, never at a corner.
 */
export function dotsStroke(r: number): string {
  const k = clamp(r, PIXEL_LIMITS.r);
  const b = k + 1;
  const P = "var(--px)";
  const B = px(b);
  const two = px(2);
  // A corner cell is lit when its distance to the corner (dx + dy) has the
  // parity of k: the cells where the corner meets the sides are lit. Each
  // lit cell is one --paper layer, placed from its own corner: the four
  // corners mirror each other, and the colour follows --paper.
  const lit = cornerCells(k).filter(([x, y]) => (x + y) % 2 === k % 2);
  const ink = "linear-gradient(var(--paper), var(--paper))";
  const corners = (["left", "right"] as const).flatMap((sx) =>
    (["top", "bottom"] as const).flatMap((sy) =>
      lit.map(([x, y]) => `${ink} ${sx} ${px(x)} ${sy} ${px(y)} / ${P} ${P} no-repeat`),
    ),
  );
  // First half of a side: an odd number of whole cells, about half of it;
  // second half: the rest, in whole cells, from the other corner.
  // 100% is the width for a horizontal side, the height for a vertical one.
  const side = `(100% - 2 * ${B})`;
  const first = `clamp(0px, round(down, calc(${side} / 2), ${two}) + ${P}, calc${side})`;
  const second = `max(0px, round(down, calc(${side} - ${first}), ${P}))`;
  const dash = (dir: string) =>
    `repeating-linear-gradient(${dir}, transparent 0 ${P}, var(--paper) 0 ${two})`;
  const h = (dir: string, pos: string, len: string) =>
    `${dash(dir)} ${pos} / ${len} ${P} no-repeat`;
  const v = (dir: string, pos: string, len: string) =>
    `${dash(dir)} ${pos} / ${P} ${len} no-repeat`;
  return [
    ...corners,
    h("to right", `left ${B} top 0`, first),
    h("to left", `right ${B} top 0`, second),
    h("to right", `left ${B} bottom 0`, first),
    h("to left", `right ${B} bottom 0`, second),
    v("to bottom", `left 0 top ${B}`, first),
    v("to top", `left 0 bottom ${B}`, second),
    v("to bottom", `right 0 top ${B}`, first),
    v("to top", `right 0 bottom ${B}`, second),
  ].join(", ");
}

/**
 * Radius actually drawn on an element `height` pixels (--px) tall: `radius`,
 * or the global radius `global` when it is undefined, capped so each side
 * keeps at least one straight pixel. `inset` is 1 for a frame with a stroke,
 * whose inner silhouette must fit too. Pure: components get `global` from
 * the context (`usePixelRadius`, pixelStyle.tsx).
 */
export function fitRadius(
  radius: number | undefined,
  height: number,
  inset = 0,
  global: number = PIXEL_DEFAULTS.r,
): number {
  const r = radius ?? global;
  return Math.max(0, Math.min(r, Math.floor((height - 1 - 2 * inset) / 2)));
}
