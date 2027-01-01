import { useSyncExternalStore } from "react";
import type { Member, Squad } from "./types";

/** What the hash of the address names: a member's sheet, or a squad's section. */
export type Place =
  | { kind: "member"; squad: Squad; member: Member }
  | { kind: "roster"; squad?: Squad };

export function placeOf(hash: string, squads: readonly Squad[]): Place {
  const id = hash.replace(/^#/, "");
  for (const squad of squads) {
    const member = squad.members.find((m) => m.id === id);
    if (member) return { kind: "member", squad, member };
  }
  return { kind: "roster", squad: squads.find((t) => t.id === id) };
}

function subscribe(listener: () => void): () => void {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

/** The hash: the page is one static file, its sheets have no path of their own. */
export function useHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash);
}
