import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { pxUnit, reducedMotion, TICK_MS } from "../styles/motion";
import { usePixelRadius } from "../styles/pixelStyle";
import { cx } from "../utils/cx";
import {
  EDGE_CARD_ALIGNS,
  EDGE_CARD_SIDES,
  type EdgeCardAlign,
  type EdgeCardSide,
  EdgeDockContext,
  middleOfEdge,
} from "./edgeDockContext";
import { edgeFrames, type Size, snapUp } from "./edgeFrames";
import { Frame } from "./primitives/Frame";
import { useControlled } from "./useControlled";

export { EDGE_CARD_ALIGNS, EDGE_CARD_SIDES, type EdgeCardAlign, type EdgeCardSide };

export type EdgeCardProps = {
  /** Edge of the screen it comes out of (default "right"). In an EdgeDock, the dock's. */
  side?: EdgeCardSide;
  /** Where along that edge: top or left, middle, bottom or right (default "center"). In an EdgeDock, the dock's. */
  align?: EdgeCardAlign;
  /**
   * Distance along the edge, in --px: from the corner for `start` and `end`
   * (default 6), from the middle for `center` (default 0). For several cards
   * on one edge, an EdgeDock places them (it ignores `offset`).
   */
  offset?: number;
  /** All that shows at rest, with `peek`: a pixel icon. */
  icon: ReactNode;
  /** A little more at rest, next to the icon: a count, a dot, a word. */
  peek?: ReactNode;
  /** Its name, shown once open. */
  title: string;
  /**
   * The full content, once open: text, buttons. With `onClick`, no control
   * inside: the card is one.
   */
  children?: ReactNode;
  /** Makes the whole card one button. On touch, a first tap opens it, the next one acts. */
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  /** Open, held by the application (`onOpenChange` follows the pointer and the focus). */
  open?: boolean;
  /** Starts open, and pinned. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Width once open, in --px (default 72). */
  width?: number;
  /** Length of the opening, in ticks: half to lengthen, half to grow (default 6). */
  ticks?: number;
  /** Corner radius in --px; unset: the global radius. */
  radius?: number;
  /** Out of the edge of its container (positioned, overflow hidden), not of the screen. */
  contained?: boolean;
  className?: string;
};

/** The tab: height of the title row, in --px (48 px, a touch target). */
const TAB = 12;
/** Ticks before the pointer opens it (crossing it does not) and before it closes. */
const OPEN_AFTER = 2;
const CLOSE_AFTER = 6;
/** Ticks to come out of the edge on mount, and between two cards of a dock. */
const ENTER = 4;
const ENTER_GAP = 2;

const u = (n: number) => `calc(${n} * var(--px))`;

/**
 * Edge card: a tab out of an edge of the screen, an icon at rest, that
 * lengthens then grows into a card on hover or keyboard focus. The frame
 * goes on past the edge, so only the corners on the page show.
 *
 * Two kinds:
 * - by default the title row is the button that opens it, and the content
 *   may hold buttons. A click (or a tap) pins it open, its title inverted;
 *   another one, a click outside or Escape lets it go;
 * - with `onClick`, the whole card is one button, its title inverted under
 *   the pointer.
 *
 * On mount it slides out of the edge.
 *
 * The title row stays where the tab was: what opens never puts a button
 * under a pointer about to click. Sizes are whole --px, one per tick; under
 * reduced motion it opens at once.
 */
export function EdgeCard({
  side: ownSide = "right",
  align: ownAlign = "center",
  offset,
  icon,
  peek,
  title,
  children,
  onClick,
  open,
  defaultOpen = false,
  onOpenChange,
  width = 72,
  ticks = 6,
  radius,
  contained: ownContained = false,
  className,
}: EdgeCardProps): ReactElement {
  const dock = useContext(EdgeDockContext);
  const side = dock?.side ?? ownSide;
  const align = dock?.align ?? ownAlign;
  const contained = dock?.contained ?? ownContained;
  const [isOpen, setOpen] = useControlled(open, defaultOpen, onOpenChange);
  const [pinned, setPinned] = useState(defaultOpen);
  const bodyId = useId();
  const frame = useRef<HTMLElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const lead = useRef<HTMLSpanElement>(null);
  const body = useRef<HTMLSpanElement>(null);
  /** In a dock: the place of the tab, that the open card overflows. */
  const slot = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hovered = useRef(false);
  // After Escape: closed until the pointer or the focus comes back.
  const dismissed = useRef(false);
  const touch = useRef(false);
  // The keyboard focus holds it open.
  const held = useRef(false);
  // The focus went to a dialog the card opened: its way back does not open the card.
  const toDialog = useRef(false);

  const vertical = side === "right" || side === "left";
  const r = usePixelRadius(radius, TAB, 1);
  // Past the edge: the corners and the stroke of that side.
  const tuck = r + 1;
  // Header at the bottom when the card grows upwards.
  const up = side === "bottom" || (vertical && align === "end");
  // Icon on the right when the card lengthens to the left of the tab (or comes out of the left edge).
  const mirrored = side === "left" || (!vertical && align === "end");

  /* ── Size ─────────────────────────────────────────────────────────────── */

  /** Kept on the screen, whatever the place of its tab: its title row never moves. */
  const fit = () => {
    const box = inner.current;
    const at = frame.current?.getBoundingClientRect();
    if (contained || !box || !at) return;
    const px = pxUnit();
    const { innerWidth: vw, innerHeight: vh } = window;
    const middle = (at.left + at.right) / 2;
    const wide =
      vertical || align !== "center"
        ? mirrored === (side !== "left")
          ? at.right
          : vw - at.left
        : 2 * Math.min(middle, vw - middle);
    const room = side === "right" ? at.right - tuck * px : wide;
    box.style.maxWidth = `${Math.floor((room - 2 * px) / px) * px}px`;
    if (body.current) {
      const tall = (up ? at.bottom : vh - at.top) - (vertical ? 0 : tuck * px);
      body.current.style.maxHeight = `${Math.floor(tall / px - TAB - 2) * px}px`;
    }
  };
  const sizeOf = (shown: boolean): Size | null => {
    const box = inner.current;
    const tab = lead.current;
    if (!box || !tab) return null;
    const px = pxUnit();
    // Centred on its width: an even number of --px, or it would sit on half a one.
    const unit = !vertical && align === "center" ? px * 2 : px;
    const w = snapUp(shown ? box.offsetWidth : tab.offsetWidth, unit);
    const h = shown ? snapUp(box.offsetHeight, px) : TAB * px;
    return {
      width: w + (vertical ? tuck * px : 0),
      height: h + (vertical ? 0 : tuck * px),
    };
  };
  const settle = (shown: boolean) => {
    const el = frame.current;
    const tab = sizeOf(false);
    if (slot.current && tab) {
      slot.current.style.width = `${tab.width - (vertical ? tuck * pxUnit() : 0)}px`;
      slot.current.style.height = `${tab.height - (vertical ? 0 : tuck * pxUnit())}px`;
    }
    fit();
    const size = sizeOf(shown);
    if (!el || !size) return;
    el.style.width = `${size.width}px`;
    el.style.height = `${size.height}px`;
  };
  const sizing = useRef({ sizeOf, settle });
  sizing.current = { sizeOf, settle };

  /** On mount: out of the edge, by whole --px; in a dock, each card after the one before. */
  const enter = () => {
    const el = frame.current;
    if (!el || reducedMotion()) return;
    const px = pxUnit();
    const depth = (vertical ? el.offsetWidth : el.offsetHeight) - tuck * px;
    const out = side === "right" || side === "bottom" ? 1 : -1;
    const at = (width: number) => (vertical ? `${out * width}px 0px` : `0px ${out * width}px`);
    const from = { width: depth, height: 0 };
    const steps = [from, ...edgeFrames(from, { width: 0, height: 0 }, ENTER, px)];
    const place = slot.current;
    const rank =
      place?.parentElement && !dock?.mounted.current
        ? [...place.parentElement.children].indexOf(place)
        : 0;
    const play = el.animate(
      steps.map((s, i) => ({ translate: at(s.width), offset: i / ENTER, easing: "step-end" })),
      { duration: ENTER * TICK_MS, delay: rank * ENTER_GAP * TICK_MS, fill: "backwards" },
    );
    // Measured on the way in, the room left for it was wrong. Cancelled when it opens first.
    play.finished.then(() => sizing.current.settle(drawn.current === true)).catch(() => {});
  };

  const drawn = useRef<boolean | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a change of `isOpen` plays; `ticks` is read then.
  useLayoutEffect(() => {
    const el = frame.current;
    const first = drawn.current === null;
    if (!el || drawn.current === isOpen) return;
    drawn.current = isOpen;
    // From where it is: an opening may be turned back halfway.
    const from: Size = { width: el.offsetWidth, height: el.offsetHeight };
    for (const a of el.getAnimations()) a.cancel();
    el.removeAttribute("data-moving");
    sizing.current.settle(isOpen);
    const to = sizing.current.sizeOf(isOpen);
    if (first) enter();
    if (first || !to || reducedMotion()) return;
    const frames = edgeFrames(from, to, ticks, pxUnit());
    // Still drawn as open while it closes (its layer, global.css).
    el.toggleAttribute("data-moving", true);
    const play = el.animate(
      [...frames, to].map((f, i) => ({
        width: `${f.width}px`,
        height: `${f.height}px`,
        offset: i / frames.length,
        easing: "step-end",
      })),
      { duration: frames.length * TICK_MS },
    );
    play.finished.then(() => el.removeAttribute("data-moving")).catch(() => {});
  }, [isOpen]);

  // Its content, its place or its settings change: the new size, at once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the props that move the sizes.
  useLayoutEffect(() => {
    sizing.current.settle(isOpen);
    const watch = new ResizeObserver(() => sizing.current.settle(isOpen));
    if (inner.current) watch.observe(inner.current);
    if (lead.current) watch.observe(lead.current);
    const onResize = () => sizing.current.settle(isOpen);
    window.addEventListener("resize", onResize);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [isOpen, side, align, tuck]);

  /* ── Pointer, focus, keyboard ─────────────────────────────────────────── */

  const later = (next: boolean, after: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), after * TICK_MS);
  };
  const now = (next: boolean) => {
    clearTimeout(timer.current);
    if (next !== isOpen) setOpen(next);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const release = () => {
    held.current = false;
    setPinned(false);
    now(false);
  };
  const letGo = useRef(release);
  letGo.current = release;
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      dismissed.current = true;
      // The content closes: the focus goes back to the title row.
      const el = frame.current;
      if (el?.contains(document.activeElement) && document.activeElement !== el) {
        el.querySelector<HTMLElement>("[data-edge-tab]")?.focus();
      }
      letGo.current();
    };
    const onDown = (e: PointerEvent) => {
      if (!frame.current?.contains(e.target as Node)) letGo.current();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [isOpen]);

  const events = {
    onPointerEnter: (e: ReactPointerEvent) => {
      if (e.pointerType === "touch") return;
      hovered.current = true;
      dismissed.current = false;
      later(true, OPEN_AFTER);
    },
    onPointerLeave: (e: ReactPointerEvent) => {
      if (e.pointerType === "touch") return;
      hovered.current = false;
      clearTimeout(timer.current);
      if (!pinned && !held.current) later(false, CLOSE_AFTER);
    },
    onPointerDown: (e: ReactPointerEvent) => {
      touch.current = e.pointerType === "touch";
    },
    onFocus: (e: FocusEvent) => {
      const back = toDialog.current;
      toDialog.current = false;
      if (dismissed.current || !e.target.matches(":focus-visible")) return;
      if (back && !body.current?.contains(e.target)) return;
      held.current = true;
      now(true);
    },
    onBlur: (e: FocusEvent) => {
      if (e.currentTarget.contains(e.relatedTarget)) return;
      dismissed.current = false;
      toDialog.current = !!e.relatedTarget?.closest("dialog");
      // A button of the content opened it: the card waits, for the focus to come back to it.
      if (held.current && toDialog.current && body.current?.contains(e.target)) return;
      held.current = false;
      if (!pinned && !hovered.current) later(false, OPEN_AFTER);
    },
  };

  /** The title row: a mouse pins what the hover opened; a key or a tap opens and closes. */
  const toggle = (e: MouseEvent) => {
    const mouse = e.detail > 0 && !touch.current;
    const next = mouse ? !pinned : !isOpen;
    dismissed.current = false;
    setPinned(next);
    if (!mouse || next) now(next);
  };
  const act = (e: MouseEvent<HTMLElement>) => {
    if (e.detail > 0 && touch.current && !isOpen) {
      setPinned(true);
      now(true);
      return;
    }
    onClick?.(e);
  };

  /* ── Place ────────────────────────────────────────────────────────────── */

  // In a dock, from the corner of its slot; on its own, along the edge.
  const along = dock ? 0 : (offset ?? (align === "center" ? 0 : 6));
  const place: CSSProperties = {
    position: contained || dock ? "absolute" : "fixed",
    [side]: u(-tuck),
  };
  if (align === "center" && !vertical) {
    place.left = middleOfEdge(u(along));
    place.transform = "translateX(-50%)";
  } else if (align === "center" && !dock) place.top = middleOfEdge(u(along - TAB / 2));
  else if (vertical) place[up ? "bottom" : "top"] = u(along);
  else place[align === "start" ? "left" : "right"] = u(along);

  // The content keeps its full size and place; the frame uncovers it.
  const hold: CSSProperties = {
    width: u(width),
    ...(side === "left" || mirrored ? { right: 0 } : { left: 0 }),
    ...(up ? { bottom: side === "bottom" ? u(tuck) : 0 } : { top: side === "top" ? u(tuck) : 0 }),
  };

  /* ── Drawing ──────────────────────────────────────────────────────────── */

  const whole = onClick !== undefined;
  const header = (
    <>
      <span
        ref={lead}
        className={cx(
          "flex h-full min-w-[calc(var(--px)*12)] shrink-0 items-center gap-2",
          mirrored
            ? "flex-row-reverse pr-[calc(var(--px)*4)] pl-[calc(var(--px)*3)]"
            : "pr-[calc(var(--px)*3)] pl-[calc(var(--px)*4)]",
        )}
      >
        <span className="inline-flex shrink-0">{icon}</span>
        {peek != null && <span className="inline-flex shrink-0 items-center">{peek}</span>}
      </span>
      <span
        className={cx(
          "plabel min-w-0 flex-1 truncate leading-none",
          mirrored ? "pl-[calc(var(--px)*4)]" : "pr-[calc(var(--px)*4)]",
        )}
      >
        {title}
      </span>
    </>
  );
  const row = cx("pedge-row flex w-full items-center text-left", mirrored && "flex-row-reverse");
  const rowStyle = { height: u(TAB) };
  const content = (
    <span
      ref={inner}
      className={cx("absolute flex", up ? "flex-col-reverse" : "flex-col")}
      style={hold}
    >
      {whole ? (
        <span className={row} style={rowStyle}>
          {header}
        </span>
      ) : (
        <button
          type="button"
          data-edge-tab=""
          aria-expanded={isOpen}
          aria-controls={children != null ? bodyId : undefined}
          onClick={toggle}
          className={cx(row, pinned && isOpen && "pinv")}
          style={rowStyle}
        >
          {header}
        </button>
      )}
      {children != null && (
        <span
          ref={body}
          id={bodyId}
          inert={!isOpen}
          className={cx(
            "pscroll block px-[calc(var(--px)*4)] text-left text-[15px] leading-snug",
            up ? "pt-[calc(var(--px)*4)] pb-2" : "pt-2 pb-[calc(var(--px)*4)]",
          )}
        >
          {children}
        </span>
      )}
    </span>
  );
  const shared = {
    radius,
    height: TAB,
    "data-open": isOpen || undefined,
    className: cx("pedge pointer-events-auto overflow-clip", whole && "pedge-button", className),
    style: place,
    ...events,
  };
  const card = whole ? (
    <Frame
      as="button"
      type="button"
      ref={frame as React.RefObject<HTMLButtonElement | null>}
      onClick={act}
      {...shared}
    >
      {content}
    </Frame>
  ) : (
    <Frame as="section" ref={frame} aria-label={title} {...shared}>
      {content}
    </Frame>
  );
  return dock ? (
    <div ref={slot} className="relative shrink-0">
      {card}
    </div>
  ) : (
    card
  );
}
