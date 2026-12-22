import {
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { pxUnit, reducedMotion, TICK_MS } from "../styles/motion";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";

type Phase = "opening" | "open" | "closing" | "closed";

type Props = {
  /** Shown or hidden: each change plays the opening or the closing. */
  open: boolean;
  /**
   * Mounted open, it plays the opening too. Default: what is there from the
   * start just shows.
   */
  appear?: boolean;
  children: ReactNode;
  /** Radius of the switch-on silhouette: the radius of the framed child. */
  radius?: number;
  /** Length of the opening and of the closing, in ticks. */
  ticks?: number;
  /** Notches of the opening, after the first line. */
  steps?: number;
  /** Called once the closing is over and the content is gone. */
  onClosed?: () => void;
  /** Called once the opening is over and the content shows (focus it then). */
  onOpened?: () => void;
  className?: string;
  style?: CSSProperties;
};

/**
 * Cathode-ray switch-on. Opening: the frame appears as a one --px
 * horizontal line, then opens in height in `steps` notches; the content
 * only shows at the end. Closing: the frame collapses into a line, then
 * into a point. Each state holds for whole ticks; heights are whole --px.
 * Under reduced motion, the content appears and disappears at once.
 *
 * The animated outline is an empty Frame laid over the content, which
 * stays in place (hidden) so the layout does not move.
 */
export function Crt({
  open,
  appear = false,
  children,
  radius,
  ticks = 4,
  steps = 4,
  onClosed,
  onOpened,
  className,
  style,
}: Props): ReactElement | null {
  const [phase, setPhase] = useState<Phase>(open && !appear ? "open" : "closed");
  const box = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  // The last `open` played: a re-run of the effect with the same value
  // (React strict mode mounts twice) must not replay the switch-on.
  const played = useRef(open && !appear);
  const closed = useRef(onClosed);
  closed.current = onClosed;
  const opened = useRef(onOpened);
  opened.current = onOpened;
  // onOpened waits for the render where the content is shown (it can take
  // the focus then; hidden, it could not).
  const announce = useRef(false);
  useEffect(() => {
    if (phase !== "open" || !announce.current) return;
    announce.current = false;
    opened.current?.();
  }, [phase]);

  // A change of `open` starts the matching phase; the first render only with `appear`.
  useLayoutEffect(() => {
    if (played.current === open) return;
    played.current = open;
    if (reducedMotion()) {
      setPhase(open ? "open" : "closed");
      if (open) announce.current = true;
      else closed.current?.();
      return;
    }
    setPhase(open ? "opening" : "closing");
  }, [open]);

  useLayoutEffect(() => {
    if (phase !== "opening" && phase !== "closing") return;
    const el = ghost.current;
    const host = box.current;
    if (!el || !host) return;
    const px = pxUnit();
    const { width, height } = host.getBoundingClientRect();
    const snap = (v: number) => `${Math.max(px, Math.round(v / px) * px)}px`;
    const full = { width: `${width}px`, height: `${height}px` };
    const n = Math.max(1, Math.round(steps));
    let frames: Keyframe[];
    if (phase === "opening") {
      // A line, then n notches up to the full height.
      frames = [
        { width: full.width, height: snap(px) },
        ...Array.from({ length: n }, (_, i) => ({
          width: full.width,
          height: i === n - 1 ? full.height : snap((height * (i + 1)) / n),
        })),
      ];
    } else {
      // n - 1 notches down, a line, then a point.
      frames = [
        full,
        ...Array.from({ length: n - 1 }, (_, i) => ({
          width: full.width,
          height: snap((height * (n - 1 - i)) / n),
        })),
        { width: full.width, height: snap(px) },
        { width: snap(px), height: snap(px) },
      ];
    }
    // Each frame holds for the same share of the length, without in-between.
    const timed = frames.map((f, i) => ({
      ...f,
      offset: i / frames.length,
      easing: "step-end",
    }));
    const anim = el.animate([...timed, { ...frames[frames.length - 1], offset: 1 }], {
      duration: Math.max(1, Math.round(ticks)) * TICK_MS,
      fill: "forwards",
    });
    let live = true;
    anim.finished
      .then(() => {
        if (!live) return;
        setPhase(phase === "opening" ? "open" : "closed");
        if (phase === "closing") closed.current?.();
        else announce.current = true;
      })
      .catch(() => {});
    return () => {
      live = false;
      anim.cancel();
    };
  }, [phase, ticks, steps]);

  if (phase === "closed") return null;
  const animating = phase === "opening" || phase === "closing";
  return (
    <div ref={box} className={cx("relative", className)} style={style}>
      <div className={animating ? "invisible" : undefined} aria-hidden={animating || undefined}>
        {children}
      </div>
      {animating && (
        <Frame
          ref={ghost}
          radius={radius}
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        />
      )}
    </div>
  );
}
