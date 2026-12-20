/**
 * A board's display settings, kept per board in localStorage: the custom
 * fields shown on its cards, and in the dialog of an issue. Display
 * preferences, no secret (field names only).
 */

export type PrefStorage = Pick<Storage, "getItem" | "setItem">;

export const DEFAULT_CARD_FIELDS: readonly string[] = ["Type", "Assignee", "Merge request URL"];

export const cardFieldsEntry = (agileId: string) => `#core-nexus/youtrack/card-fields/${agileId}`;

export function readCardFields(agileId: string, storage: PrefStorage = localStorage): string[] {
  try {
    const v: unknown = JSON.parse(storage.getItem(cardFieldsEntry(agileId)) ?? "null");
    if (Array.isArray(v) && v.every((x) => typeof x === "string")) return v;
  } catch {
    // An unreadable preference falls back to the default.
  }
  return [...DEFAULT_CARD_FIELDS];
}

export function writeCardFields(
  agileId: string,
  fields: readonly string[],
  storage: PrefStorage = localStorage,
): void {
  storage.setItem(cardFieldsEntry(agileId), JSON.stringify(fields));
}

export const dialogFieldsEntry = (agileId: string) =>
  `#core-nexus/youtrack/dialog-fields/${agileId}`;

/** The fields shown in an issue's dialog; null (the default): every field with a value. */
export function readDialogFields(
  agileId: string,
  storage: PrefStorage = localStorage,
): string[] | null {
  try {
    const v: unknown = JSON.parse(storage.getItem(dialogFieldsEntry(agileId)) ?? "null");
    if (Array.isArray(v) && v.every((x) => typeof x === "string")) return v;
  } catch {
    // An unreadable preference falls back to the default.
  }
  return null;
}

export function writeDialogFields(
  agileId: string,
  fields: readonly string[],
  storage: PrefStorage = localStorage,
): void {
  storage.setItem(dialogFieldsEntry(agileId), JSON.stringify(fields));
}

export const SELECTED_BOARD_ENTRY = "#core-nexus/youtrack/board";

/** The board last chosen, on this machine (an agile id), or null. */
export function readSelectedBoard(storage: PrefStorage = localStorage): string | null {
  const v = storage.getItem(SELECTED_BOARD_ENTRY);
  return v && /^[\w-]+$/.test(v) ? v : null;
}

export function writeSelectedBoard(agileId: string, storage: PrefStorage = localStorage): void {
  storage.setItem(SELECTED_BOARD_ENTRY, agileId);
}

/**
 * The board to show: the one the URL names, else the one last chosen,
 * else the first; each only if it is still a starred board.
 */
export function pickBoard(
  favorites: readonly string[],
  wanted: string | undefined,
  stored: string | null,
): string | undefined {
  for (const id of [wanted, stored]) if (id && favorites.includes(id)) return id;
  return favorites[0];
}
