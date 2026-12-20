import { cx, type LoaderProps } from "@core-nexus/ds";
// The duck's cells stay with PixelDuck in the DS icons until the Pixel Forge rebase.
import {
  DUCK_BRAIN,
  DUCK_CELLS,
  DUCK_OUTLINE_PATH,
} from "@core-nexus/ds/components/icons/duckPixels";
import { type CSSProperties, type ReactElement, useMemo } from "react";
import "./duck.css";

export const DUCK_LOADER_VARIANTS = ["brain", "glitch"] as const;
export type DuckLoaderVariant = (typeof DUCK_LOADER_VARIANTS)[number];

type Props = {
  /**
   * `brain`: the brain cells blink as if the duck were thinking — loading.
   * `glitch`: the duck jerks around — error state.
   */
  variant?: DuckLoaderVariant;
  /** Integer factor: the duck is 46 x `scale` pixels. */
  scale?: number;
  /** Speed factor of the brain activity: 2 runs twice as fast. */
  speed?: number;
  /**
   * Brain activity, from 0 (still) to 1 (busy): the share of brain cells
   * that blink. At most 80 % of them ever do, so the brain stays readable.
   */
  activity?: number;
  /** Text read by screen readers. */
  label?: string;
  /**
   * Drawing only: no role, no label (the <Loader /> around it carries
   * them). Set by AppLoader.
   */
  decorative?: boolean;
  className?: string;
};

/** Ceiling on blinking cells: at least a fifth of the brain stays lit. */
const MAX_BLINKING = 0.8;

const RHYTHMS = ["brain-long", "brain-flicker", "brain-spark"] as const;

/** Mulberry32: a small seeded generator, so the activity is the same on every render. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Cell = { x: number; y: number; style?: CSSProperties };

/**
 * One draw per cell, in a fixed order: whether it blinks, its rhythm, its
 * period (0.5 to 2.4 s at speed 1) and its phase. A negative delay starts
 * each cell mid-cycle, so the brain is already active on the first frame.
 */
function brainCells(activity: number, speed: number): Cell[] {
  const share = Math.max(0, Math.min(1, activity)) * MAX_BLINKING;
  const rate = Math.max(0.05, speed);
  return DUCK_BRAIN.map(([x, y], i) => {
    const rnd = random(0xd0c + i * 977);
    const blinks = rnd() < share;
    const rhythm = RHYTHMS[Math.floor(rnd() * RHYTHMS.length)];
    const period = (0.5 + rnd() * 1.9) / rate;
    const phase = rnd() * period;
    if (!blinks) return { x, y };
    return {
      x,
      y,
      style: {
        animationName: rhythm,
        animationDuration: `${period.toFixed(2)}s`,
        animationDelay: `-${phase.toFixed(2)}s`,
      },
    };
  });
}

/**
 * Animated loader built from the pixel duck: the outline stays still, each
 * brain cell is its own square. Everything moves in hard steps: never a
 * fade, which would produce grays. With reduced motion the brain stays fully
 * lit; the label is announced either way.
 */
export function DuckLoader({
  variant = "brain",
  scale = 1,
  speed = 1,
  activity = 0.6,
  label = "Loading…",
  decorative = false,
  className,
}: Props): ReactElement {
  // The glitch variant keeps a still, fully lit brain: the whole duck moves.
  const cells = useMemo(
    () => brainCells(variant === "brain" ? activity : 0, speed),
    [variant, activity, speed],
  );
  const size = DUCK_CELLS * Math.max(1, Math.round(scale));
  return (
    <span
      role={decorative ? undefined : "status"}
      aria-live={decorative ? undefined : "polite"}
      className={cx(
        "relative inline-block isolate overflow-hidden",
        variant === "glitch" && "duck-glitch",
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${DUCK_CELLS} ${DUCK_CELLS}`}
        width={size}
        height={size}
        shapeRendering="crispEdges"
        fill="currentColor"
        aria-hidden="true"
        className="block"
      >
        <path d={DUCK_OUTLINE_PATH} />
        {cells.map(({ x, y, style }) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={1}
            height={1}
            className={style ? "brain-cell" : undefined}
            style={style}
          />
        ))}
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/**
 * The loader of Core Nexus for the design system's <Loader /> (set on the
 * app's PixelStyleProvider): the duck, about `size` --px wide (46 screen
 * pixels per scale step, at least one).
 */
export function AppLoader({ size }: LoaderProps): ReactElement {
  return <DuckLoader decorative scale={Math.max(1, Math.round((size * 4) / 46))} />;
}
