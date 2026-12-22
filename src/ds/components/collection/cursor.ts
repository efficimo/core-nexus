export type CollectionKey = string | number;

type KeyOf<T> = (item: T, index: number) => CollectionKey;

/** A row remembered by its key, and the index it was last seen at. */
export type RowMark = { readonly key: CollectionKey; readonly index: number };

/** Where the marked row is now, -1 when it is gone. */
export function indexOfMark<T>(
  mark: RowMark | null,
  items: readonly T[],
  itemKey: KeyOf<T>,
): number {
  if (!mark) return -1;
  const { key, index } = mark;
  // Where it was, first: the list seldom moves.
  if (index < items.length && itemKey(items[index] as T, index) === key) return index;
  return items.findIndex((item, i) => itemKey(item, i) === key);
}

/**
 * The row the keyboard cursor is on: the marked one, wherever a sort or a
 * refresh put it; gone, the one that took its place; -1 without any.
 */
export function cursorIndex<T>(
  mark: RowMark | null,
  items: readonly T[],
  itemKey: KeyOf<T>,
): number {
  if (!mark) return -1;
  const at = indexOfMark(mark, items, itemKey);
  return at >= 0 ? at : Math.min(mark.index, items.length - 1);
}

/**
 * What tells a list from the next one, for "its end was reached": its length
 * and the keys at both ends. Not its identity: an array rebuilt on every
 * render would ask for the next page without end.
 */
export function listMark<T>(items: readonly T[], itemKey: KeyOf<T>): string {
  const n = items.length;
  if (n === 0) return "";
  return JSON.stringify([n, itemKey(items[0] as T, 0), itemKey(items[n - 1] as T, n - 1)]);
}
