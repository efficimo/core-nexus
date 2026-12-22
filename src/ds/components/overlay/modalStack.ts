/**
 * The modal windows of the design system on screen, the last one on top.
 * What must stay above them and usable (the toasts) goes inside the top one:
 * all the rest of the page is inert, its top layer included.
 */
let stack: readonly HTMLDialogElement[] = [];
const listeners = new Set<() => void>();

function set(next: readonly HTMLDialogElement[]): void {
  stack = next;
  for (const l of listeners) l();
}

/** A modal opens, or stays after all: on top. */
export function enterModal(dialog: HTMLDialogElement): void {
  set([...stack.filter((d) => d !== dialog), dialog]);
}

/** A modal closes, as soon as its exit starts. */
export function leaveModal(dialog: HTMLDialogElement): void {
  if (stack.includes(dialog)) set(stack.filter((d) => d !== dialog));
}

export function topModal(): HTMLDialogElement | null {
  return stack[stack.length - 1] ?? null;
}

export function onModals(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
