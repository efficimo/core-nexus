import { Button, Dialog, Field, Input } from "@core-nexus/ds";
import { TEAM_ID } from "@core-nexus/integrations/payfit";
import { type FormEvent, type ReactElement, useEffect, useState } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The team edited; null: a new one. */
  team: { id: string; members: readonly string[] } | null;
  /** Everyone in the feed, to pick from. */
  people: readonly string[];
  /** The ids already taken, refused for a new team. */
  taken: readonly string[];
  busy?: boolean;
  /** Why the worker refused the last change. */
  error?: string | null;
  onSave: (id: string, members: string[]) => void;
  onDelete?: (id: string) => void;
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Creates or edits a team of the worker (its admin token): an id, then its
 * members, toggled among the people of the feed. A member the feed does not
 * know (not arrived yet) stays, shown apart, until removed.
 */
export function TeamDialog({
  open,
  onOpenChange,
  team,
  people,
  taken,
  busy,
  error,
  onSave,
  onDelete,
}: Props): ReactElement {
  const [id, setId] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [idError, setIdError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);

  // Each opening, or another team, starts from the team as it is; not each
  // new `team`: the teams are fetched again while one is edited.
  const teamId = team?.id;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the members are read when the dialog opens, then typed over.
  useEffect(() => {
    if (!open) return;
    setId(teamId ?? "");
    setMembers([...(team?.members ?? [])]);
    setFilter("");
    setIdError(undefined);
    setConfirming(false);
  }, [open, teamId]);

  const chosen = new Set(members);
  const inFeed = new Set(people);
  const outside = members.filter((m) => !inFeed.has(m));
  const visible = people.filter((p) => fold(p).includes(fold(filter.trim())));
  const toggle = (name: string) =>
    setMembers((m) => (m.includes(name) ? m.filter((x) => x !== name) : [...m, name]));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = id.trim();
    if (!team) {
      if (!TEAM_ID.test(clean)) {
        setIdError("Lowercase letters, digits and dashes, 40 at most: pixar, flux-port.");
        return;
      }
      if (taken.includes(clean)) {
        setIdError("This team exists already: edit it instead.");
        return;
      }
    }
    setIdError(undefined);
    onSave(team?.id ?? clean, members);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} width={160}>
      <Dialog.Title>{team ? `Team ${team.id}` : "New team"}</Dialog.Title>
      <Dialog.Body>
        <form id="cycles-team" noValidate onSubmit={submit} className="flex flex-col gap-4">
          {!team && (
            <Field label="Id" htmlFor="cycles-team-id" error={idError}>
              <Input
                id="cycles-team-id"
                autoComplete="off"
                spellCheck={false}
                placeholder="pixar"
                value={id}
                onChange={(e) => setId(e.target.value)}
                invalid={!!idError}
              />
            </Field>
          )}
          <p className="text-[15px] opacity-80">
            {members.length} {members.length === 1 ? "member" : "members"}.
          </p>
          <Field label="Find a person" htmlFor="cycles-team-filter">
            <Input
              id="cycles-team-filter"
              autoComplete="off"
              spellCheck={false}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </Field>
          <div className="flex max-h-[40vh] flex-wrap gap-2 overflow-y-auto">
            {visible.map((name) => (
              <Button
                key={name}
                size="sm"
                selected={chosen.has(name)}
                aria-pressed={chosen.has(name)}
                onClick={() => toggle(name)}
              >
                {name}
              </Button>
            ))}
            {visible.length === 0 && <p className="text-[15px]">No one by that name.</p>}
          </div>
          {outside.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="plabel-sm">Not in the feed yet</h3>
              <div className="flex flex-wrap gap-2">
                {outside.map((name) => (
                  <Button key={name} size="sm" selected aria-pressed onClick={() => toggle(name)}>
                    {name}
                  </Button>
                ))}
              </div>
            </section>
          )}
          {error && (
            <p role="alert" className="pband text-[16px]">
              {error}
            </p>
          )}
        </form>
      </Dialog.Body>
      <Dialog.Actions>
        {team && onDelete && (
          <Button
            danger
            disabled={busy}
            onClick={() => (confirming ? onDelete(team.id) : setConfirming(true))}
          >
            {confirming ? "Delete for everyone" : "Delete"}
          </Button>
        )}
        <Dialog.Close>Cancel</Dialog.Close>
        <Button type="submit" form="cycles-team" busy={busy}>
          Save
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}
