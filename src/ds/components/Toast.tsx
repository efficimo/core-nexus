import {
  type ReactElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "../utils/cx";
import { Button } from "./Button";
import { Crt } from "./Crt";
import { IconButton } from "./IconButton";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { ditherOut } from "./overlay/Modal";
import { onModals, topModal } from "./overlay/modalStack";
import { Frame } from "./primitives/Frame";
import { StatusGlyph } from "./status";
import { type TextEffect, TypeText } from "./TypeText";
import {
  dismiss,
  remove,
  severe,
  subscribe,
  type ToastEntry,
  toast,
  toastEntries,
  VISIBLE,
} from "./toastStore";
import { ToneMark, toneInverted } from "./tone";

export {
  dismiss,
  TOAST_TICKS,
  TOAST_TONES,
  type ToastOptions,
  type ToastTone,
  toast,
} from "./toastStore";

export const TOAST_PLACEMENTS = ["bottom-right", "bottom-left", "top-right", "top-left"] as const;
export type ToastPlacement = (typeof TOAST_PLACEMENTS)[number];

/** `toast()` and `dismiss()`, for a component; a <ToastRegion> must be mounted. */
export function useToast(): { toast: typeof toast; dismiss: typeof dismiss } {
  return { toast, dismiss };
}

/* ── Region ─────────────────────────────────────────────────────────────── */

const PLACEMENT: Record<ToastPlacement, string> = {
  "bottom-right": "bottom-6 right-6 items-end flex-col-reverse",
  "bottom-left": "bottom-6 left-6 items-start flex-col-reverse",
  "top-right": "top-6 right-6 items-end flex-col",
  "top-left": "top-6 left-6 items-start flex-col",
};

type RegionProps = {
  /** Corner of the viewport (default "bottom-right"); the newest toast is nearest to it. */
  placement?: ToastPlacement;
  /** Default text effect of the toasts (default "none"). */
  effect?: TextEffect;
  /** Width of a toast, in --px (default 96). */
  width?: number;
  /** Corner radius in --px; unset: the global radius. */
  radius?: number;
  /** Accessible name of the region (default "Notifications"). */
  label?: string;
};

/**
 * Where the toasts show: mount it once, near the root. Three at most at a
 * time, the next ones wait in line. Two live regions announce them to
 * screen readers: polite for neutral and success, assertive for error.
 *
 * Above a modal, and usable there: everything lives in one element, a manual
 * popover (the top layer) that moves into the modal on top. Outside it, it
 * would be inert, however high.
 */
export function ToastRegion({
  placement = "bottom-right",
  effect = "none",
  width = 96,
  radius,
  label = "Notifications",
}: RegionProps): ReactElement {
  const all = useSyncExternalStore(subscribe, toastEntries, toastEntries);
  const modal = useSyncExternalStore(onModals, topModal, () => null);
  const home = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  // In place before the toasts render into it: they measure themselves.
  useLayoutEffect(() => {
    const el = document.createElement("div");
    el.className = "ptoasts";
    el.setAttribute("popover", "manual");
    raise(el, topModal() ?? home.current);
    setHost(el);
    return () => el.remove();
  }, []);
  useLayoutEffect(() => {
    if (host) raise(host, modal ?? home.current);
  }, [host, modal]);
  const shown = all.slice(0, VISIBLE);
  const say = (e: ToastEntry) => (e.body ? `${e.title}. ${e.body}` : e.title);
  const content = (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="false">
        {shown
          .filter((e) => !severe(e.tone))
          .map((e) => (
            <p key={e.id}>{say(e)}</p>
          ))}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="false">
        {shown
          .filter((e) => severe(e.tone))
          .map((e) => (
            <p key={e.id}>{say(e)}</p>
          ))}
      </div>
      <section
        aria-label={label}
        className={cx("pointer-events-none fixed z-50 flex gap-3", PLACEMENT[placement])}
      >
        {shown.map((e) => (
          <ToastItem
            key={e.id}
            entry={e}
            effect={e.effect ?? effect}
            width={width}
            radius={radius}
          />
        ))}
      </section>
    </>
  );
  return (
    <>
      <div ref={home} className="contents" />
      {host && createPortal(content, host)}
    </>
  );
}

/** Puts the toasts in `place`, on top of the top layer (moved, a popover closes). */
function raise(host: HTMLElement, place: HTMLElement | null): void {
  if (!place || host.parentElement === place) return;
  place.append(host);
  host.showPopover?.();
}

/* ── One toast ──────────────────────────────────────────────────────────── */

function ToastItem({
  entry,
  effect,
  width,
  radius,
}: {
  entry: ToastEntry;
  effect: TextEffect;
  width: number;
  radius?: number;
}): ReactElement {
  const { id, title, body, tone, action, duration, leaving } = entry;
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [entered, setEntered] = useState(false);
  const [paused, setPaused] = useState(false);

  // Mounted closed, then opened: the Crt plays its switch-on.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Leaving: the dither fade, then out of the store.
  useEffect(() => {
    if (!leaving) return;
    const el = ref.current;
    if (!el) {
      remove(id);
      return;
    }
    ditherOut(el).then(() => remove(id));
  }, [leaving, id]);

  const gravity = tone === "neutral" || tone === "success" ? undefined : tone;
  const error = toneInverted(gravity);
  const text = (s: string) => (entered ? <TypeText text={s} effect={effect} /> : s);
  // Neutral and success: a small sign, hidden from screen readers; a
  // gravity: the warning sign, the prefix and the hidden label (ToneMark).
  const icon = gravity ? (
    <ToneMark tone={gravity} />
  ) : (
    <span aria-hidden="true">
      {tone === "success" ? (
        <StatusGlyph status="ok" />
      ) : (
        <PixelIcon def={ICONS.diamond} scale={1} />
      )}
    </span>
  );
  // The time left: a ring around the cross, counting once the toast is
  // shown, paused on hover and focus. None when the toast stays (null).
  const close = (
    <IconButton
      aria-label={
        duration === null ? `Dismiss: ${title}` : `Dismiss: ${title} (closes automatically)`
      }
      countdown={
        duration === null
          ? undefined
          : {
              duration,
              paused: !entered || paused || leaving,
              onDone: () => dismiss(id),
              radius: 4,
            }
      }
      onClick={() => dismiss(id)}
    >
      {/* 3 x 3 --px, in a 9 x 9 ring: a small mark, a 32 to 36 px target. */}
      <PixelIcon def={ICONS.x} scale={4} />
    </IconButton>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hover and focus only pause the countdown; the toast's own controls are the buttons inside.
    <div
      ref={ref}
      className="pointer-events-auto"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <Crt open={on} radius={radius} onOpened={() => setEntered(true)}>
        <Frame
          role="group"
          aria-label={title}
          radius={radius}
          className="flex flex-col overflow-hidden"
          style={{ width: `min(calc(${width} * var(--px)), calc(100vw - 48px))` }}
        >
          {/* Error and danger: the header inverted (paper), merging into the
              stroke, as on Panel; the close button takes the paper ground (--ground). */}
          <div className={cx("flex items-center gap-3 py-2 pr-2 pl-4", error && "pinv")}>
            <span className="inline-flex shrink-0 items-center gap-2">{icon}</span>
            <p className="min-w-0 flex-1 text-[16px] leading-tight">{text(title)}</p>
            {close}
          </div>
          {(body || action) && (
            <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
              {body && <p className="text-[14px] leading-snug">{text(body)}</p>}
              {action && (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => {
                      action.onClick();
                      dismiss(id);
                    }}
                  >
                    {action.label}
                  </Button>
                </div>
              )}
            </div>
          )}
        </Frame>
      </Crt>
    </div>
  );
}
