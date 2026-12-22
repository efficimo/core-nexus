import { Button, Drawer, Field, Input } from "@core-nexus/ds";
import type { Teams } from "@core-nexus/integrations/payfit";
import { type ReactElement, useState } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Everyone in the feed. */
  people: readonly string[];
  /** The people shown; null: everyone. */
  shown: readonly string[] | null;
  onShownChange: (shown: string[] | null) => void;
  /** The worker's teams: a toggle each shows or hides its members. */
  teams?: Teams;
  /** Why the teams are not listed: loading, or the worker's error. */
  teamsNote?: string;
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * What the calendar shows, on this machine: a toggle per team (pressed: all
 * its members shown), one per person, a filter to find a name, everyone or
 * no one in one click. The teams are only picked here: TeamsDrawer changes them.
 */
export function UsersDrawer({
  open,
  onOpenChange,
  people,
  shown,
  onShownChange,
  teams = {},
  teamsNote,
}: Props): ReactElement {
  const [filter, setFilter] = useState("");
  const selected = new Set(shown ?? people);
  const visible = people.filter((p) => fold(p).includes(fold(filter.trim())));
  // Everyone chosen again: back to "everyone", so newcomers show too.
  const choose = (next: string[]) =>
    onShownChange(people.every((p) => next.includes(p)) ? null : next);
  const toggle = (name: string) =>
    choose(selected.has(name) ? [...selected].filter((p) => p !== name) : [...selected, name]);
  // A team's members the feed knows: those the calendar can show.
  const inFeed = (id: string) => (teams[id] ?? []).filter((m) => people.includes(m));
  const teamShown = (id: string) => {
    const members = inFeed(id);
    return members.length > 0 && members.every((m) => selected.has(m));
  };
  const toggleTeam = (id: string) => {
    const members = inFeed(id);
    choose(
      teamShown(id)
        ? [...selected].filter((p) => !members.includes(p))
        : [...new Set([...selected, ...members])],
    );
  };
  const teamIds = Object.keys(teams).sort();
  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="right" size={120}>
      <Drawer.Title closable>Users</Drawer.Title>
      <Drawer.Body>
        <div className="flex flex-col gap-3">
          <p className="text-[15px] opacity-80">
            {shown === null
              ? `Everyone in the feed, ${people.length} people, newcomers included.`
              : `${selected.size} of ${people.length} people.`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" selected={shown === null} onClick={() => onShownChange(null)}>
              Everyone
            </Button>
            <Button size="sm" selected={shown?.length === 0} onClick={() => onShownChange([])}>
              No one
            </Button>
          </div>
          {(teamIds.length > 0 || teamsNote) && (
            <section className="flex flex-col gap-2">
              <h3 className="plabel-sm">Teams</h3>
              {teamsNote && <p className="text-[15px]">{teamsNote}</p>}
              <div className="flex flex-wrap gap-2">
                {teamIds.map((id) => (
                  <Button
                    key={id}
                    size="sm"
                    selected={teamShown(id)}
                    aria-pressed={teamShown(id)}
                    disabled={inFeed(id).length === 0}
                    onClick={() => toggleTeam(id)}
                  >
                    {id} · {inFeed(id).length}
                  </Button>
                ))}
              </div>
            </section>
          )}
          <Field label="Find a person" htmlFor="cycles-filter">
            <Input
              id="cycles-filter"
              autoComplete="off"
              spellCheck={false}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            {visible.map((name) => (
              <Button
                key={name}
                size="sm"
                selected={selected.has(name)}
                onClick={() => toggle(name)}
              >
                {name}
              </Button>
            ))}
            {visible.length === 0 && <p className="text-[15px]">No one by that name.</p>}
          </div>
        </div>
      </Drawer.Body>
    </Drawer>
  );
}
