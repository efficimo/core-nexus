/**
 * The custom fields shown on a board's cards, kept per board in
 * localStorage: a display preference, no secret (field names only).
 */

export type PrefStorage = Pick<Storage, "getItem" | "setItem">;

export const DEFAULT_CARD_FIELDS: readonly string[] = ["Type", "Assignee"];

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
