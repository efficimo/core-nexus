import { Button, Drawer } from "@core-nexus/ds";
import type { Teams } from "@core-nexus/integrations/payfit";
import type { ReactElement } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The worker's teams, by id. */
  teams: Teams;
  /** Why the teams are not listed: loading, or the worker's error. */
  note?: string;
  /** Edits a team; null: a new one. */
  onEdit: (id: string | null) => void;
};

/**
 * The worker's teams, to manage (its admin token): each with its members and
 * Edit, and a new one. A change is for everyone with the token; who the
 * calendar shows is chosen in UsersDrawer.
 */
export function TeamsDrawer({ open, onOpenChange, teams, note, onEdit }: Props): ReactElement {
  const ids = Object.keys(teams).sort();
  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="right" size={120}>
      <Drawer.Title closable>Teams</Drawer.Title>
      <Drawer.Body>
        <div className="flex flex-col gap-4">
          <p className="text-[15px] opacity-80">
            Shared: a change here is for everyone with the token.
          </p>
          {note && <p className="text-[15px]">{note}</p>}
          {ids.length === 0 && !note && <p className="text-[15px]">No team yet.</p>}
          {ids.length > 0 && (
            <ul className="flex flex-col gap-4">
              {ids.map((id) => {
                const members = teams[id] ?? [];
                return (
                  <li key={id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="plabel-sm">
                        {id} · {members.length}
                      </h3>
                      <p className="mt-1 text-[15px] [overflow-wrap:anywhere]">
                        {members.length > 0 ? members.join(", ") : "No member."}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      aria-label={`Edit the team ${id}`}
                      aria-haspopup="dialog"
                      onClick={() => onEdit(id)}
                    >
                      Edit
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Drawer.Body>
      <Drawer.Actions>
        <Button aria-haspopup="dialog" onClick={() => onEdit(null)}>
          New team
        </Button>
      </Drawer.Actions>
    </Drawer>
  );
}
