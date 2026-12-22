import { RefreshFailed } from "@core-nexus/components/domain/RefreshFailed";
import { StatePanel } from "@core-nexus/components/domain/StatePanel";
import { CyclesIcon } from "@core-nexus/components/icons/navIcons";
import { Button, cx, Loader, Panel } from "@core-nexus/ds";
import {
  type Absence,
  type Day,
  type Month,
  monthOf,
  type Teams,
} from "@core-nexus/integrations/payfit";
import type { Coverage } from "@core-nexus/integrations/payfit/coverage";
import { errorMessage } from "@core-nexus/utils/errorMessage";
import { type ReactElement, type RefObject, useMemo, useRef, useState } from "react";
import { CyclesDock } from "./CyclesDock";
import { MonthCalendar, type MonthCalendarHandle } from "./MonthCalendar";
import { SubscriptionDialog, type SubscriptionDraft } from "./SubscriptionDialog";
import { TeamDialog } from "./TeamDialog";
import { TeamsDrawer } from "./TeamsDrawer";
import { UsersDrawer } from "./UsersDrawer";

/** What the Cycles page shows: one state of the worker connection. */
export type CyclesState =
  | { kind: "loading"; label?: string }
  | { kind: "locked" }
  | { kind: "disconnected"; error?: string | null }
  | { kind: "error"; message: string }
  | {
      kind: "connected";
      people: readonly string[];
      absences: readonly Absence[];
      /** The months whose absences are known; undefined: all of them. */
      coverage?: Coverage;
      /** Something could not be fetched, for this reason: what is shown may be out of date. */
      failure?: string | null;
      /** Fetching absences (months just scrolled to). */
      refreshing?: boolean;
      workerUrl?: string;
      /** The worker's teams. */
      teams?: Teams;
      /** Why the teams are not there (loading, or the worker's error). */
      teamsNote?: string;
      /** The admin token is there: the teams can be changed. */
      admin?: boolean;
    };

type Props = {
  state: CyclesState;
  /** Today: the calendar opens on its month, Today brings it back. */
  today: Day;
  /** The people shown; null: everyone. */
  shown: readonly string[] | null;
  onShownChange?: (shown: string[] | null) => void;
  onConnect?: () => void;
  onReconnect?: () => void;
  /** Fetches again what failed. */
  onRetry?: () => void;
  /** Asks to confirm the disconnection. */
  onDisconnect?: () => void;
  /** Signs out of Core Nexus (locked: the worker's key needs the password). */
  onSignInAgain?: () => void;
  /** The calendar drew other months: the page fetches their absences. */
  onMonthsChange?: (first: Month, last: Month) => void;
  /** What the subscription link of what is shown holds, for its dialog; null: no link (no one shown). */
  subscription?: SubscriptionDraft | null;
  /** Copies the calendar-app subscription URL of what is shown, with this calendar name. */
  onCopySubscription?: (name: string) => Promise<void>;
  /** Saves a team (admin token); rejects with the worker's reason. */
  onSaveTeam?: (id: string, members: string[]) => Promise<void>;
  /** Deletes a team (admin token). */
  onDeleteTeam?: (id: string) => Promise<void>;
};

/**
 * The Cycles page, without its data: the team's absences, month after month,
 * in one scrolling calendar; its actions in a dock on the right edge, that
 * open who it shows and the teams, a drawer each. The route
 * (routes/cycles) feeds it; the stories show each state.
 */
export function CyclesView({
  state,
  today,
  shown,
  onShownChange,
  onConnect,
  onReconnect,
  onRetry,
  onDisconnect,
  onSignInAgain,
  onMonthsChange,
  subscription = null,
  onCopySubscription,
  onSaveTeam,
  onDeleteTeam,
}: Props): ReactElement {
  const [subscribing, setSubscribing] = useState(false);
  const [drawer, setDrawer] = useState<"users" | "teams" | null>(null);
  const calendar = useRef<MonthCalendarHandle>(null);
  const connected = state.kind === "connected" ? state : null;
  // The team being edited: its id, "" for a new one, null when closed.
  const [editing, setEditing] = useState<string | null>(null);
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const teams = connected?.teams ?? {};
  const run = (job: Promise<void>) => {
    setTeamBusy(true);
    setTeamError(null);
    job
      .then(() => setEditing(null))
      .catch((e: unknown) => setTeamError(errorMessage(e)))
      .finally(() => setTeamBusy(false));
  };

  return (
    // Connected: the tabs of the dock keep clear of the calendar and its scrollbar.
    <div className={cx("flex flex-col gap-4", connected && "pr-12")}>
      {connected && (
        <CyclesDock
          today={today}
          people={connected.people.length}
          shown={shown?.length ?? null}
          teams={Object.keys(teams).length}
          workerUrl={connected.workerUrl}
          onToday={() => calendar.current?.scrollTo(monthOf(today))}
          onUsers={() => setDrawer("users")}
          onTeams={connected.admin && onSaveTeam ? () => setDrawer("teams") : undefined}
          onSubscribe={onCopySubscription && (subscription ? () => setSubscribing(true) : null)}
          onReconnect={onReconnect}
          onDisconnect={onDisconnect}
        />
      )}
      {connected && (
        <UsersDrawer
          open={drawer === "users"}
          onOpenChange={(o) => setDrawer(o ? "users" : null)}
          people={connected.people}
          shown={shown}
          onShownChange={(s) => onShownChange?.(s)}
          teams={teams}
          teamsNote={connected.teamsNote}
        />
      )}
      {connected?.admin && onSaveTeam && (
        <TeamsDrawer
          open={drawer === "teams"}
          onOpenChange={(o) => setDrawer(o ? "teams" : null)}
          teams={teams}
          note={connected.teamsNote}
          onEdit={(id) => {
            setTeamError(null);
            setEditing(id ?? "");
          }}
        />
      )}
      {connected && onCopySubscription && (
        <SubscriptionDialog
          open={subscribing}
          onOpenChange={setSubscribing}
          draft={subscription}
          onCopy={onCopySubscription}
        />
      )}
      {connected && onSaveTeam && (
        <TeamDialog
          open={editing !== null}
          onOpenChange={(o) => {
            if (!o && !teamBusy) setEditing(null);
          }}
          team={editing ? { id: editing, members: teams[editing] ?? [] } : null}
          people={connected.people}
          taken={Object.keys(teams)}
          busy={teamBusy}
          error={teamError}
          onSave={(id, members) => run(onSaveTeam(id, members))}
          onDelete={onDeleteTeam && ((id) => run(onDeleteTeam(id)))}
        />
      )}
      {connected?.failure && (
        <RefreshFailed message={connected.failure} busy={connected.refreshing} onRetry={onRetry} />
      )}
      <Body
        state={state}
        today={today}
        shown={shown}
        calendar={calendar}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onRetry={onRetry}
        onSignInAgain={onSignInAgain}
        onMonthsChange={onMonthsChange}
        onOpenDrawer={() => setDrawer("users")}
      />
    </div>
  );
}

function Body({
  state,
  today,
  shown,
  calendar,
  onConnect,
  onReconnect,
  onRetry,
  onSignInAgain,
  onMonthsChange,
  onOpenDrawer,
}: Pick<
  Props,
  | "state"
  | "today"
  | "shown"
  | "onConnect"
  | "onReconnect"
  | "onRetry"
  | "onSignInAgain"
  | "onMonthsChange"
> & {
  calendar: RefObject<MonthCalendarHandle | null>;
  onOpenDrawer: () => void;
}): ReactElement {
  const shownSet = useMemo(() => (shown ? new Set(shown) : null), [shown]);
  switch (state.kind) {
    case "loading":
      return (
        <Panel title="Cycles">
          <div className="flex justify-center py-10">
            <Loader label={state.label ?? "Loading the absences"} showLabel />
          </div>
        </Panel>
      );
    case "locked":
      return (
        <StatePanel
          title="Cycles"
          icon={<CyclesIcon />}
          label="Cycles is locked"
          text="This session was opened without the key that guards the absences' connection: it is unlocked by your password. Sign in again to connect."
        >
          <Button onClick={onSignInAgain}>Sign in again</Button>
        </StatePanel>
      );
    case "disconnected":
      return (
        <StatePanel
          title="Cycles"
          icon={<CyclesIcon />}
          label="The absences are not connected"
          error={!!state.error}
          text={state.error}
        >
          <Button onClick={onConnect}>Connect</Button>
        </StatePanel>
      );
    case "error":
      return (
        <StatePanel
          title="Cycles"
          icon={<CyclesIcon />}
          label="The absences could not be loaded"
          error
          text={state.message}
        >
          <Button onClick={onRetry}>Retry</Button>
          <Button variant="ghost" onClick={onReconnect}>
            Change the connection
          </Button>
        </StatePanel>
      );
    case "connected":
      if (shown?.length === 0) {
        return (
          <StatePanel title="Cycles" icon={<CyclesIcon />} label="No one is shown">
            <Button onClick={onOpenDrawer}>Choose people</Button>
          </StatePanel>
        );
      }
      return (
        <div className="relative">
          <Panel title="Cycles">
            <MonthCalendar
              ref={calendar}
              absences={state.absences}
              coverage={state.coverage}
              shown={shownSet}
              today={today}
              onMonthsChange={onMonthsChange}
            />
          </Panel>
          {state.refreshing && (
            <span className="absolute top-1 right-5">
              <Loader label="Updating" size={8} />
            </span>
          )}
        </div>
      );
  }
}
