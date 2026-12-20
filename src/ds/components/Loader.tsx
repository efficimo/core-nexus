import { type ComponentType, type ReactElement, useMemo } from "react";
import { useOffscreenPause } from "../styles/motion";
import { type LoaderProps, usePixelStyle } from "../styles/pixelStyle";
import { cx } from "../utils/cx";
import { RingStrip, RingSvg, ringCells, ringPath } from "./primitives/CountdownRing";

export type { LoaderProps };

/** Cells of the default loader's segment. */
const SEGMENT = 4;

/**
 * The default loader, neutral: the pixel ring of CountdownRing, a segment
 * of four cells going round it, one cell per tick. Pure CSS on the
 * compositor: a film strip of the n positions (RingStrip), moved one frame
 * per tick. Under reduced motion the segment stays still at twelve o'clock.
 */
export function RingLoader({ size }: LoaderProps): ReactElement {
  // The ring fills the box: radius (size - 1) / 2, odd sides only.
  const radius = Math.max(2, Math.floor((size - 1) / 2));
  const ring = ringCells(radius);
  const n = ring.length;
  const frames = useMemo(
    () =>
      Array.from({ length: n }, (_, f) =>
        Array.from({ length: SEGMENT }, (_, i) => ring[(f + i) % n]).filter(
          (c): c is readonly [number, number] => c !== undefined,
        ),
      ),
    [ring, n],
  );
  const side = `calc(${2 * radius + 1} * var(--px))`;
  return (
    <span className="relative inline-block" style={{ width: side, height: side }}>
      {/* The track: the whole ring in a 50 % dither. */}
      <span className="absolute inset-0 [mask:var(--dither-mask)]">
        <RingSvg radius={radius} d={ringPath(ring)} />
      </span>
      <RingStrip
        radius={radius}
        frames={frames}
        className="pring-loop"
        style={{ animationDuration: `calc(var(--tick) * ${n})` }}
      />
    </span>
  );
}

type Props = {
  /** What is loading, for screen readers (always present); default "Loading". */
  label?: string;
  /** Also shows the label under the drawing (on a solid band). */
  showLabel?: boolean;
  /** Size in --px, the side of the drawing; default 9. */
  size?: number;
  /** A loader for this place only; default: the provider's, else the ring. */
  loader?: ComponentType<LoaderProps>;
  className?: string;
};

/**
 * Something is loading. role="status" and aria-live="polite", the label
 * always readable by screen readers, visible on demand. Draws the loader of
 * PixelStyleProvider (`loader`: an application puts its own, e.g. its logo),
 * or the default ring; a `loader` prop overrides both here. Animated in
 * ticks, still under reduced motion (each loader sees to it).
 */
export function Loader({
  label = "Loading",
  showLabel = false,
  size = 9,
  loader,
  className,
}: Props): ReactElement {
  const theme = usePixelStyle();
  const Draw = loader ?? theme.loader ?? RingLoader;
  // Off screen, the loader's animation waits (any loader drawn inside).
  const pause = useOffscreenPause<HTMLDivElement>();
  return (
    <div
      ref={pause}
      role="status"
      aria-live="polite"
      className={cx("inline-flex flex-col items-center gap-3", className)}
    >
      <span aria-hidden="true" className="inline-flex">
        <Draw label={label} size={size} />
      </span>
      {showLabel ? (
        <span className="pband plabel-sm">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}
