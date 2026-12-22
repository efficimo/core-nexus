import type { Teams } from "./client";

/** What the subscription link asks the worker for: teams, people, or (neither) everyone. */
export type SubscriptionTarget = {
  readonly teams?: readonly string[];
  readonly people?: readonly string[];
};

/**
 * What the subscription link of the people shown holds: everyone; else, when
 * they are exactly some teams (as far as the feed knows them), those teams,
 * so the subscription follows their changes; else the names. Null when no
 * one is shown: a link that names nobody is everyone's.
 */
export function subscriptionOf(
  shown: readonly string[] | null,
  people: readonly string[],
  teams: Teams,
): SubscriptionTarget | null {
  if (shown === null) return {};
  if (shown.length === 0) return null;
  const want = new Set(shown);
  const known = (id: string) => (teams[id] ?? []).filter((m) => people.includes(m));
  const whole = Object.keys(teams).filter((id) => {
    const m = known(id);
    return m.length > 0 && m.every((p) => want.has(p));
  });
  const covered = new Set(whole.flatMap(known));
  if (whole.length > 0 && covered.size === want.size) return { teams: whole.sort() };
  return { people: [...shown].sort((a, b) => a.localeCompare(b, "fr")) };
}

/** The same in words, for the dialog that copies the link, and a calendar name to start from. */
export function describeSubscription({ teams, people }: SubscriptionTarget): {
  summary: string;
  defaultName: string;
} {
  if (teams) {
    const list = teams.join(", ");
    return {
      summary: `${teams.length === 1 ? "The team" : "The teams"} ${list}: the link follows their changes.`,
      defaultName: `Absences ${list}`,
    };
  }
  return {
    summary: people
      ? `The ${people.length === 1 ? "one person" : `${people.length} people`} shown, by name.`
      : "Everyone in the feed, newcomers included.",
    defaultName: "Absences PayFit",
  };
}
