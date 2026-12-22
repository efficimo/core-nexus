/**
 * The toasts: one list for the page, written by toast() and dismiss(), read
 * by <ToastRegion>. Internal: Toast.tsx exports what the application uses.
 */
import type { TextEffect } from "./TypeText";

export const TOAST_TONES = ["neutral", "success", "info", "warning", "error", "danger"] as const;
export type ToastTone = (typeof TOAST_TONES)[number];

/** Default life of a neutral or success toast, in ticks (5 s). */
export const TOAST_TICKS = 100;
/** Toasts shown at once; the next ones wait in line. */
export const VISIBLE = 3;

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

export type ToastEntry = Required<Pick<ToastOptions, "title" | "tone">> &
  Omit<ToastOptions, "title" | "tone" | "duration"> & {
    id: number;
    duration: number | null;
    leaving: boolean;
  };

let entries: readonly ToastEntry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function set(next: readonly ToastEntry[]): void {
  entries = next;
  for (const l of listeners) l();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function toastEntries(): readonly ToastEntry[] {
  return entries;
}

/** Error and danger: announced assertively, no auto-close. */
export function severe(tone: ToastTone): boolean {
  return tone === "error" || tone === "danger";
}

/** Shows a toast (or queues it behind three others); returns its id. */
export function toast(options: ToastOptions): number {
  const tone = options.tone ?? "neutral";
  const id = nextId++;
  const duration =
    options.duration === undefined ? (severe(tone) ? null : TOAST_TICKS) : options.duration;
  set([...entries, { ...options, tone, id, duration, leaving: false }]);
  if (import.meta.env?.DEV) warnUnseen(options.title);
  return id;
}

/**
 * Dismisses a toast: it fades out, then the next one in line shows. One that
 * nobody sees yet (in line, or no region) just goes.
 */
export function dismiss(id: number): void {
  const at = entries.findIndex((e) => e.id === id);
  if (at < 0) return;
  if (at >= VISIBLE || listeners.size === 0) remove(id);
  else set(entries.map((e) => (e.id === id ? { ...e, leaving: true } : e)));
}

/** Takes a toast out, once its fade is over. */
export function remove(id: number): void {
  set(entries.filter((e) => e.id !== id));
}

/** Development only. Later, not at once: a region may be mounting along with the caller. */
function warnUnseen(title: string): void {
  setTimeout(() => {
    if (listeners.size === 0) {
      console.warn(`toast("${title}"): no <ToastRegion> is mounted, nothing shows.`);
    }
  });
}
