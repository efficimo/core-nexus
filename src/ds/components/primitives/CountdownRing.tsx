import {
  type AnimationEvent,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useMemo,
  useRef,
} from "react";
import { usePageHidden } from "../../styles/motion";
import { cx } from "../../utils/cx";

/** Default radius of the ring, in cells (--px): a 13 x 13 grid. */
export const RING_RADIUS = 6;

/** Side of the grid of a ring of radius `r`, in --px. */
export const ringSize = (r: number) => 2 * r + 1;

const RINGS = new Map<number, ReadonlyArray<readonly [number, number]>>();

/**
 * The cells of a pixel circle of radius `r` on a (2r + 1)-wide grid
 * (midpoint algorithm: no anti-aliasing, no doubled cell), sorted by angle
 * from twelve o'clock, clockwise. Shared by CountdownRing and the default
 * Loader.
 */
export function ringCells(r: number): ReadonlyArray<readonly [number, number]> {
  const known = RINGS.get(r);
  if (known) return known;
  const c = r;
  const cells = new Set<string>();
  let x = r;
  let y = 0;
  let err = 1 - r;
  while (x >= y) {
    for (const [dx, dy] of [
      [x, y],
      [y, x],
      [-y, x],
      [-x, y],
      [-x, -y],
      [-y, -x],
      [y, -x],
      [x, -y],
    ] as const) {
      cells.add(`${c + dx},${c + dy}`);
    }
    y += 1;
    if (err < 0) err += 2 * y + 1;
    else {
      x -= 1;
      err += 2 * (y - x) + 1;
    }
  }
  const angle = ([cx, cy]: readonly [number, number]) => {
    const a = Math.atan2(cx - c, c - cy);
    return a < 0 ? a + 2 * Math.PI : a;
  };
  const ring = [...cells]
    .map((k) => k.split(",").map(Number) as unknown as readonly [number, number])
    .sort((a, b) => angle(a) - angle(b));
  RINGS.set(r, ring);
  return ring;
}

/** A ring's cells as one SVG path, in cells. */
export function ringPath(cells: ReadonlyArray<readonly [number, number]>): string {
  return cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");
}

/** The ring's SVG, over its whole box, in currentColor. */
export function RingSvg({ radius, d }: { radius: number; d: string }): ReactElement {
  const n = ringSize(radius);
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${n} ${n}`}
      shapeRendering="crispEdges"
      fill="currentColor"
      className="absolute inset-0 h-full w-full"
    >
      <path d={d} />
    </svg>
  );
}

/**
 * A ring animation as a film strip: every frame of the ring drawn once, one
 * under the other, in a box one frame high; a CSS animation moves the strip
 * up by whole frames (translateY, steps()). A transform runs on the
 * compositor: no style recalc, no paint, no React render per tick.
 * `frames` are the cells lit in each frame.
 */
export function RingStrip({
  radius,
  frames,
  className,
  style,
  onAnimationEnd,
}: {
  radius: number;
  frames: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
  className: string;
  style?: CSSProperties;
  onAnimationEnd?: (e: AnimationEvent<HTMLSpanElement>) => void;
}): ReactElement {
  const n = ringSize(radius);
  const d = frames
    .map((cells, f) => cells.map(([x, y]) => `M${x} ${y + f * n}h1v1h-1z`).join(""))
    .join("");
  return (
    <span aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <span
        className={cx("pring-strip absolute inset-x-0 top-0 block", className)}
        style={
          {
            height: `${frames.length * 100}%`,
            "--strip-frames": frames.length,
            ...style,
          } as CSSProperties
        }
        onAnimationEnd={onAnimationEnd}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${n} ${n * frames.length}`}
          shapeRendering="crispEdges"
          fill="currentColor"
          className="block h-full w-full"
        >
          <path d={d} />
        </svg>
      </span>
    </span>
  );
}

export const COUNTDOWN_MODES = ["drain", "fill"] as const;
export type CountdownMode = (typeof COUNTDOWN_MODES)[number];

export type CountdownRingProps = {
  /** Length of the countdown, in ticks. */
  duration: number;
  /** Stops the count where it is (hover, focus); resumes from there. */
  paused?: boolean;
  /** "drain" (default): full, then empties; "fill": empty, then fills. */
  mode?: CountdownMode;
  /** Called once, when the count reaches 0. */
  onDone?: () => void;
  /** Radius in cells (--px); default 6, a 13 x 13 ring. */
  radius?: number;
  /** The centred content (an icon). */
  children?: ReactNode;
};

/**
 * A pixel ring around a centred content, that counts down in ticks: one
 * cell of the circle (radius 6 by default, 13 × 13 --px) goes out at a time, from
 * twelve o'clock, clockwise. Drawn in currentColor on the --px grid, so it
 * follows the phosphor and the inverted zones. Under reduced motion the
 * ring stays full and still; the count still runs and `onDone` still fires.
 * Decorative (aria-hidden): the control around it says what it counts.
 *
 * Pure CSS, no render per tick: a film strip of the n + 1 states of the
 * ring (RingStrip), moved one frame every total / n ticks, held on the last
 * one; its animationend fires `onDone`. Paused (and while the page is
 * hidden) the animation's play state is paused: the count resumes where it
 * was.
 */
export function CountdownRing({
  duration,
  paused = false,
  mode = "drain",
  onDone,
  radius = RING_RADIUS,
  children,
}: CountdownRingProps): ReactElement {
  const total = Math.max(1, Math.round(duration));
  const done = useRef(onDone);
  done.current = onDone;
  // A hidden page stops the count: a toast does not close unseen.
  const hidden = usePageHidden();
  const ring = ringCells(radius);
  const n = ring.length;
  // Frame k: k cells gone (drain: from twelve o'clock) or lit (fill).
  const frames = useMemo(
    () =>
      Array.from({ length: n + 1 }, (_, k) =>
        mode === "drain" ? ring.slice(k) : ring.slice(0, k),
      ),
    [ring, n, mode],
  );
  const side = `calc(${ringSize(radius)} * var(--px))`;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: side, height: side }}>
      <RingStrip
        radius={radius}
        frames={frames}
        className={cx(
          "pring-count",
          mode === "fill" && "pring-fill",
          (paused || hidden) && "pring-paused",
        )}
        style={{ animationDuration: `calc(var(--tick) * ${total})` }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) done.current?.();
        }}
      />
      {children}
    </span>
  );
}
