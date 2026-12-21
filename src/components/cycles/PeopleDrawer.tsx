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
  /** Edits a team (null: a new one); set only with the admin token. */
  onEditTeam?: (id: string | null) => void;
  /** The worker's URL, shown with the connection's actions. */
  workerUrl?: string;
  onReconnect?: () => void;
  onDisconnect?: () => void;
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * What the calendar shows, on this machine: a toggle per team (pressed: all
 * its members shown), one per person, a filter to find a name, everyone or
 * no one in one click. Below, the worker connection.
 */
export function PeopleDrawer({
  open,
  onOpenChange,
  people,
  shown,
  onShownChange,
  teams = {},
  teamsNote,
  onEditTeam,
  workerUrl,
  onReconnect,
  onDisconnect,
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
      <Drawer.Title closable>Shown in Cycles</Drawer.Title>
      <Drawer.Body>
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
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
            {(teamIds.length > 0 || onEditTeam || teamsNote) && (
              <section className="flex flex-col gap-2">
                <h3 className="plabel-sm">Teams</h3>
                {teamsNote && <p className="text-[15px]">{teamsNote}</p>}
                <div className="flex flex-wrap gap-2">
                  {teamIds.map((id) => (
                    <span key={id} className="inline-flex">
                      <Button
                        size="sm"
                        selected={teamShown(id)}
                        aria-pressed={teamShown(id)}
                        disabled={inFeed(id).length === 0}
                        onClick={() => toggleTeam(id)}
                      >
                        {id} · {inFeed(id).length}
                      </Button>
                      {onEditTeam && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Edit the team ${id}`}
                          onClick={() => onEditTeam(id)}
                        >
                          Edit
                        </Button>
                      )}
                    </span>
                  ))}
                  {onEditTeam && (
                    <Button size="sm" variant="ghost" onClick={() => onEditTeam(null)}>
                      + New team
                    </Button>
                  )}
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
          </section>
          {(onReconnect || onDisconnect) && (
            <section className="flex flex-col gap-3">
              <h3 className="plabel-sm">Worker</h3>
              {workerUrl && <p className="break-all font-mono text-[14px]">{workerUrl}</p>}
              <div className="flex flex-wrap gap-2">
                {onReconnect && (
                  <Button size="sm" onClick={onReconnect}>
                    Change the token
                  </Button>
                )}
                {onDisconnect && (
                  <Button size="sm" danger onClick={onDisconnect}>
                    Disconnect
                  </Button>
                )}
              </div>
            </section>
          )}
        </div>
      </Drawer.Body>
    </Drawer>
  );
}
