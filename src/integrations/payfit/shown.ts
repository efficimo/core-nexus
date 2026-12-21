/**
 * The people the Cycles calendar shows, chosen by the user and kept on this
 * machine. Nothing chosen yet (null): everyone in the feed.
 */
export type PrefStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const SHOWN = "#core-nexus/cycles/shown";

export function readShown(storage: PrefStorage = localStorage): string[] | null {
  try {
    const v: unknown = JSON.parse(storage.getItem(SHOWN) ?? "null");
    return Array.isArray(v) && v.every((s) => typeof s === "string") ? v : null;
  } catch {
    return null;
  }
}

/** Keeps the choice; null forgets it (everyone again). */
export function writeShown(
  people: readonly string[] | null,
  storage: PrefStorage = localStorage,
): void {
  if (people === null) storage.removeItem(SHOWN);
  else storage.setItem(SHOWN, JSON.stringify(people));
}
