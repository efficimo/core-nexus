import type { Agile } from "./schemas";

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

/** The name to sort on: without the emoji or signs some boards start with. */
function sortName(name: string): string {
  return name.replace(/^[^\p{L}\p{N}]+/u, "") || name;
}

/** Favourites first, then the others; by name in each group. */
export function sortBoards(boards: readonly Agile[]): Agile[] {
  return [...boards].sort(
    (a, b) =>
      Number(b.favorite) - Number(a.favorite) ||
      collator.compare(sortName(a.name), sortName(b.name)),
  );
}
