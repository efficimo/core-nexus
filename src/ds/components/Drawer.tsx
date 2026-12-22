import {
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
} from "react";
import { pxUnit, reducedMotion, TICK_MS } from "../styles/motion";
import { cx } from "../utils/cx";
import {
  ditherOut,
  ModalActions,
  ModalBody,
  ModalClose,
  type ModalProps,
  ModalShell,
  ModalTitle,
} from "./overlay/Modal";
import { useControlled } from "./useControlled";

export const DRAWER_SIDES = ["right", "left", "bottom"] as const;
export type DrawerSide = (typeof DRAWER_SIDES)[number];

export type DrawerProps = ModalProps & {
  /** Edge it comes from (default "right"). */
  side?: DrawerSide;
  /** Width (left, right) or height (bottom), in --px (default 96 / 60). */
  size?: number;
  /** Length of the slide, in ticks (default 6). */
  ticks?: number;
  className?: string;
};

/** Whole --px notches of a slide over `dist` px, one per tick. */
function slideFrames(dist: number, ticks: number, side: DrawerSide, inward: boolean): Keyframe[] {
  const px = pxUnit();
  const n = Math.max(1, Math.round(ticks));
  const axis = side === "bottom" ? "Y" : "X";
  const sign = side === "left" ? -1 : 1;
  const at = (i: number) => {
    // Offset still to travel after i notches, snapped to the --px grid.
    const left = Math.round((dist * (n - i)) / n / px) * px;
    return { transform: `translate${axis}(${sign * left}px)` };
  };
  const steps = Array.from({ length: n + 1 }, (_, i) => at(i));
  const frames = inward ? steps : steps.reverse();
  return frames.map((f, i) => ({ ...f, offset: i / n, easing: "step-end" }));
}

/**
 * Drawer: a modal panel against an edge of the viewport, on the native
 * <dialog> like Dialog (same parts: Drawer.Title, Body, Actions, Close).
 * No full frame: a single 3 --px solid line on its inner edge. Title and
 * actions stay in place, the body scrolls (pscroll). It slides in by whole
 * --px notches, one per tick, and slides back out; the backdrop fades in
 * and out in dither. Under reduced motion it appears and goes at once.
 */
function DrawerRoot({
  open,
  defaultOpen = false,
  onOpenChange,
  side = "right",
  size,
  ticks = 6,
  className,
  ...modal
}: DrawerProps): ReactElement {
  const [isOpen, setOpen] = useControlled(open, defaultOpen, onOpenChange);
  const panelRef = useRef<HTMLDivElement>(null);
  const extent = size ?? (side === "bottom" ? 60 : 96);

  const exit = async (dialog: HTMLDialogElement) => {
    const panel = panelRef.current;
    if (!panel || reducedMotion()) return;
    const dist = side === "bottom" ? panel.offsetHeight : panel.offsetWidth;
    const backdrop = dialog.querySelector<HTMLElement>(":scope > [data-backdrop]");
    const slide = panel.animate(slideFrames(dist, ticks, side, false), {
      duration: ticks * TICK_MS,
      fill: "forwards",
    });
    await Promise.all([slide.finished, backdrop ? ditherOut(backdrop) : Promise.resolve()]);
    // Back in place for the next opening; the dialog closes in this same
    // task, before any paint.
    slide.cancel();
  };

  return (
    <ModalShell
      {...modal}
      isOpen={isOpen}
      setOpen={setOpen}
      exit={exit}
      panel={({ onEntered, children }) => (
        <DrawerPanel
          ref={panelRef}
          side={side}
          extent={extent}
          ticks={ticks}
          className={className}
          onEntered={onEntered}
        >
          {children}
        </DrawerPanel>
      )}
    />
  );
}

const EDGE: Record<DrawerSide, string> = {
  right: "top-0 bottom-0 right-0",
  left: "top-0 bottom-0 left-0",
  bottom: "left-0 right-0 bottom-0",
};

/** The 3 --px line, on the inner edge. */
const LINE: Record<DrawerSide, string> = {
  right: "inset-y-0 left-0 w-3",
  left: "inset-y-0 right-0 w-3",
  bottom: "inset-x-0 top-0 h-3",
};

function DrawerPanel({
  ref,
  side,
  extent,
  ticks,
  className,
  onEntered,
  children,
}: {
  ref: RefObject<HTMLDivElement | null>;
  side: DrawerSide;
  extent: number;
  ticks: number;
  className?: string;
  onEntered: () => void;
  children: ReactNode;
}): ReactElement {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the entrance plays once, on mount.
  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    if (reducedMotion()) {
      onEntered();
      return;
    }
    const dist = side === "bottom" ? panel.offsetHeight : panel.offsetWidth;
    const anim = panel.animate(slideFrames(dist, ticks, side, true), {
      duration: ticks * TICK_MS,
      fill: "backwards",
    });
    anim.finished.then(onEntered).catch(() => {});
    return () => anim.cancel();
  }, []);
  const sizeStyle: CSSProperties =
    side === "bottom"
      ? { height: `min(calc(${extent} * var(--px)), 100vh)` }
      : { width: `min(calc(${extent} * var(--px)), 100vw)` };
  return (
    <div
      ref={ref}
      className={cx(
        "absolute flex flex-col",
        EDGE[side],
        side === "right" ? "pl-3" : side === "left" ? "pr-3" : "pt-3",
        className,
      )}
      style={{ ...sizeStyle, background: "var(--ink)" }}
    >
      <span
        aria-hidden="true"
        className={cx("absolute", LINE[side])}
        style={{ background: "var(--paper)" }}
      />
      {children}
    </div>
  );
}

export const Drawer = Object.assign(DrawerRoot, {
  Title: ModalTitle,
  Body: ModalBody,
  Actions: ModalActions,
  Close: ModalClose,
});
