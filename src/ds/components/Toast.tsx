import { type ReactElement, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cx } from "../utils/cx";
import { Button } from "./Button";
import { Crt } from "./Crt";
import { IconButton } from "./IconButton";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { ditherOut } from "./overlay/Modal";
import { Frame } from "./primitives/Frame";
import { StatusGlyph } from "./status";
import { type TextEffect, TypeText } from "./TypeText";
import { ToneMark, toneInverted } from "./tone";

export const TOAST_TONES = ["neutral", "success", "info", "warning", "error", "danger"] as const;
export type ToastTone = (typeof TOAST_TONES)[number];
export const TOAST_PLACEMENTS = ["bottom-right", "bottom-left", "top-right", "top-left"] as const;
export type ToastPlacement = (typeof TOAST_PLACEMENTS)[number];

/** Default life of a neutral or success toast, in ticks (5 s). */
export const TOAST_TICKS = 100;
/** Toasts shown at once; the next ones wait in line. */
const VISIBLE = 3;

export type ToastOptions = {
  title: string;
  body?: string;
  /**
   * "neutral" (default), "success", or a gravity (tone.tsx): "info",
   * "warning" (the sign in outline, "!"), "error" and "danger" (the sign
   * filled, "!!", the header inverted, announced assertively, no auto-close).
   */
  tone?: ToastTone;
  /** One action button; clicking it also dismisses the toast. */
  action?: { label: string; onClick: () => void };
  /**
   * Life in ticks, counted once it is shown and paused while hovered or
   * focused; `null`: stays until dismissed. Default: TOAST_TICKS, `null`
   * for an error.
   */
  duration?: number | null;
  /** Text effect of title and body; default: the region's (`none`). */
  effect?: TextEffect;
};

type Entry = Required<Pick<ToastOptions, "title" | "tone">> &
  Omit<ToastOptions, "title" | "tone" | "duration"> & {
    id: number;
    duration: number | null;
    leaving: boolean;
  };

/* ── Store: one for the page, read by the region, written by toast() ──────
   A singleton at module level, not a React context: toast() and dismiss()
   work from anywhere, in a component or not (a query's onError, a store).
   A toast called before the region mounts waits in line and shows then. */

let entries: Entry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Shows a toast (or queues it behind three others); returns its id. */
export function toast(options: ToastOptions): number {
  const tone = options.tone ?? "neutral";
  const id = nextId++;
  entries = [
    ...entries,
    {
      ...options,
      tone,
      id,
      duration:
        options.duration === undefined ? (severe(tone) ? null : TOAST_TICKS) : options.duration,
      leaving: false,
    },
  ];
  emit();
  return id;
}

/** Dismisses a toast: it fades out, then the next one in line shows. */
export function dismiss(id: number): void {
  entries = entries.map((e) => (e.id === id ? { ...e, leaving: true } : e));
  emit();
}

function remove(id: number): void {
  entries = entries.filter((e) => e.id !== id);
  emit();
}

/**
 * `toast()` and `dismiss()`, for a component. Not needed: both are plain
 * functions, imported as they are; kept for the components that use it.
 */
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
 * Where the toasts show: mount it once, near the root (the app does, in
 * main.tsx; a story mounts its own). Three at most at a
 * time, the next ones wait in line. Two live regions announce them to
 * screen readers: polite for neutral and success, assertive for error.
 */
export function ToastRegion({
  placement = "bottom-right",
  effect = "none",
  width = 96,
  radius,
  label = "Notifications",
}: RegionProps): ReactElement {
  const all = useSyncExternalStore(
    subscribe,
    () => entries,
    () => entries,
  );
  const shown = all.slice(0, VISIBLE);
  const say = (e: Entry) => (e.body ? `${e.title}. ${e.body}` : e.title);
  return (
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
}

/** Error and danger: announced assertively, no auto-close. */
function severe(tone: ToastTone): boolean {
  return tone === "error" || tone === "danger";
}

/* ── One toast ──────────────────────────────────────────────────────────── */

function ToastItem({
  entry,
  effect,
  width,
  radius,
}: {
  entry: Entry;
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
              stroke, as on Panel; the close button takes the paper ground. */}
          <div
            className={cx(
              "flex items-center gap-3 py-2 pr-2 pl-4",
              error && "pinv [--fill:var(--paper)]",
            )}
          >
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
