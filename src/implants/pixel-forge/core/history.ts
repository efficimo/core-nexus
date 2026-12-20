/**
 * Undo / redo over immutable states. `commit` records a step; `replace`
 * changes the present without one, so a drag stroke is one step: commit
 * when the stroke starts, replace while it moves.
 */
export type History<T> = {
  readonly past: readonly T[];
  readonly present: T;
  readonly future: readonly T[];
  /** Most steps kept in `past`; the oldest are dropped. */
  readonly limit: number;
};

/** The brief asks for at least 100 steps. */
export const HISTORY_LIMIT = 200;

export function createHistory<T>(present: T, limit = HISTORY_LIMIT): History<T> {
  return { past: [], present, future: [], limit };
}

/** A new step; a state identical to the present (same reference) adds none. */
export function commit<T>(h: History<T>, next: T): History<T> {
  if (next === h.present) return h;
  const past = [...h.past, h.present];
  if (past.length > h.limit) past.splice(0, past.length - h.limit);
  return { ...h, past, present: next, future: [] };
}

/** The present changed in place, without a step (the redo branch is dropped). */
export function replace<T>(h: History<T>, next: T): History<T> {
  if (next === h.present) return h;
  return { ...h, present: next, future: [] };
}

export function canUndo<T>(h: History<T>): boolean {
  return h.past.length > 0;
}

export function canRedo<T>(h: History<T>): boolean {
  return h.future.length > 0;
}

export function undo<T>(h: History<T>): History<T> {
  const prev = h.past.at(-1);
  if (prev === undefined) return h;
  return { ...h, past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  const [next, ...future] = h.future;
  if (next === undefined) return h;
  return { ...h, past: [...h.past, h.present], present: next, future };
}
