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
};

export const PIXEL_LIMITS = { r: [0, 6], n: [2, 8], w: [1, 4] } as const;

export const PIXEL_DEFAULTS: PixelStyle = { r: 2, n: 3, w: 1, type: "diag" };

/**
 * Order of the patterns of the categorical families `--cat-1` to `--cat-8`.
 * Like the old hues, the order is the mechanism: slots are assigned from
 * 1 to 8 and never recycled.
 */
const CAT_PATTERNS: HatchType[] = ["diag", "anti", "h", "v", "cross", "grid", "dash"];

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
export function hatchTile(type: HatchType, n: number, w: number): { svg: string; tile: number } {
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
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tile} ${tile}" shape-rendering="crispEdges"><rect width="${tile}" height="${tile}" fill="#000"/><g fill="#fff">${rects.join("")}</g></svg>`;
  return { svg, tile };
}

/**
 * A hatch as one `background` layer: the tile, repeated from the top-left
 * corner, sized in --px. Use in `background`, not `background-image`.
 */
export function hatch(type: HatchType, n: number, w: number): string {
  const { svg, tile } = hatchTile(type, n, w);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${u(tile)} ${u(tile)} repeat`;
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
  return { r, n, w, type };
}

/**
 * Sets the style variables on the root. Called once at application startup,
 * and on every setting change in Storybook.
 */
export function applyPixelStyle(
  style: Partial<PixelStyle> = {},
  root: HTMLElement = document.documentElement,
): PixelStyle {
  const s = normalize(style);
  if (root === document.documentElement) documentStyle = s;
  const st = root.style;
  st.setProperty("--r", String(s.r));
  for (const [k, v] of Object.entries(clipVars(s.r))) st.setProperty(k, v);
  st.setProperty("--hatch-n", String(s.n));
  st.setProperty("--hatch-w", String(s.w));
  st.setProperty("--hatch", hatch(s.type, s.n, s.w));
  // The scrolling hatch (busy) keeps one line out of two: twice the spacing,
  // same thickness. Its tile is still whole, so it loops without a seam.
  st.setProperty("--hatch-busy", hatch(s.type, s.n * 2, s.w));
  const scroll = hatchScroll(s.type, s.n * 2);
  st.setProperty("--hatch-tile", String(scroll.tile));
  st.setProperty("--hatch-step-x", String(scroll.step[0]));
  st.setProperty("--hatch-step-y", String(scroll.step[1]));
  CAT_PATTERNS.forEach((type, i) => {
    st.setProperty(`--cat-${i + 1}`, hatch(type, s.n, s.w));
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
export function clipVars(r: number): Record<"--clip-out" | "--clip-in", string> {
  return { "--clip-out": clipPath(r, 0), "--clip-in": clipPath(r, 1) };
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
