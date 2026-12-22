import { ACTION_LINK, ACTION_TEAMS } from "@core-nexus/components/icons/actionIcons";
import { NAV_ARCHITECTS, NAV_CYCLES } from "@core-nexus/components/icons/navIcons";
import { Button, EdgeCard, EdgeDock, ICONS, PixelIcon } from "@core-nexus/ds";
import type { Day } from "@core-nexus/integrations/payfit";
import type { ReactElement } from "react";

type Props = {
  today: Day;
  /** Everyone in the feed: how many. */
  people: number;
  /** The people shown: how many; null: everyone. */
  shown: number | null;
  /** The worker's teams: how many. */
  teams: number;
  workerUrl?: string;
  onToday: () => void;
  onUsers: () => void;
  /** Manages the teams; set only with the admin token. */
  onTeams?: () => void;
  /** Opens the subscription link's dialog; null: no one is shown, no link. */
  onSubscribe?: (() => void) | null;
  onReconnect?: () => void;
  onDisconnect?: () => void;
};

const TODAY = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

/**
 * The actions of Cycles, on the right edge of the screen: they stay in reach
 * however far the calendar is scrolled. Each is a whole button, but the
 * connection, whose card holds its two buttons.
 */
export function CyclesDock({
  today,
  people,
  shown,
  teams,
  workerUrl,
  onToday,
  onUsers,
  onTeams,
  onSubscribe,
  onReconnect,
  onDisconnect,
}: Props): ReactElement {
  return (
    <EdgeDock side="right" label="Cycles actions">
      <EdgeCard icon={<PixelIcon def={NAV_CYCLES} scale={1} />} title="Today" onClick={onToday}>
        Back to {TODAY.format(new Date(`${today}T00:00:00`))}.
      </EdgeCard>
      <EdgeCard
        icon={<PixelIcon def={NAV_ARCHITECTS} scale={1} />}
        peek={shown === null ? null : <span className="plabel-sm leading-none">{shown}</span>}
        title="Users"
        onClick={onUsers}
      >
        {shown === null ? `Everyone is shown, ${people} people.` : `${shown} of ${people} shown.`}
      </EdgeCard>
      {onTeams && (
        <EdgeCard icon={<PixelIcon def={ACTION_TEAMS} scale={1} />} title="Teams" onClick={onTeams}>
          {teams === 0 ? "No team yet." : `${teams} ${teams === 1 ? "team" : "teams"} to manage.`}
        </EdgeCard>
      )}
      {onSubscribe !== undefined && (
        <EdgeCard
          // A button, or not: not the same element.
          key={onSubscribe ? "link" : "no-link"}
          icon={<PixelIcon def={ACTION_LINK} scale={1} />}
          title="ICS link"
          onClick={onSubscribe ?? undefined}
        >
          {onSubscribe
            ? "Copy the link of what is shown, for a calendar app."
            : "No one is shown: there is nothing to subscribe to."}
        </EdgeCard>
      )}
      {(onReconnect || onDisconnect) && (
        <EdgeCard icon={<PixelIcon def={ICONS.settings} scale={1} />} title="Worker" width={84}>
          {workerUrl && <p className="mb-4 break-all">{workerUrl}</p>}
          <div className="flex flex-wrap gap-2">
            {onReconnect && (
              <Button size="sm" aria-haspopup="dialog" onClick={onReconnect}>
                Change the token
              </Button>
            )}
            {onDisconnect && (
              <Button size="sm" danger aria-haspopup="dialog" onClick={onDisconnect}>
                Disconnect
              </Button>
            )}
          </div>
        </EdgeCard>
      )}
    </EdgeDock>
  );
}
