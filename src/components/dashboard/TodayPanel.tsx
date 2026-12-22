import { RefreshFailed } from "@core-nexus/components/domain/RefreshFailed";
import { StatePanel } from "@core-nexus/components/domain/StatePanel";
import { CyclesIcon } from "@core-nexus/components/icons/navIcons";
import { Button, Ledger, Loader, Panel } from "@core-nexus/ds";
import type { AwaySpan, Day } from "@core-nexus/integrations/payfit";
import type { ReactElement } from "react";

/** Who is away: one state of the worker connection. */
export type TodayState =
  | { kind: "loading" }
  | { kind: "locked" }
  | { kind: "disconnected"; error?: string }
  | { kind: "error"; message: string }
  /** No one is chosen in Cycles. */
  | { kind: "no-one" }
  | {
      kind: "ready";
      now: readonly AwaySpan[];
      next: readonly AwaySpan[];
      /** The last refresh failed, for this reason. */
      failure?: string;
    };

type Props = {
  state: TodayState;
  today: Day;
  /** Goes to Cycles: the calendar, and its connection. */
  onOpen: () => void;
  onRetry?: () => void;
  onSignInAgain?: () => void;
};

const LONG = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const SHORT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const format = (f: Intl.DateTimeFormat, day: Day) => f.format(new Date(`${day}T00:00:00`));

const HALF = { am: "morning", pm: "afternoon" } as const;

function nowText({ end, half }: AwaySpan, today: Day): string {
  const until = end > today ? `until ${format(SHORT, end)}` : undefined;
  if (half) return until ? `${HALF[half]}, ${until}` : HALF[half];
  return until ?? "today";
}

function nextText({ start, end, half }: AwaySpan): string {
  if (end > start) return `${format(SHORT, start)} – ${format(SHORT, end)}`;
  return half ? `${format(SHORT, start)}, ${HALF[half]}` : format(SHORT, start);
}

/** Who is away today, and in the seven days that follow, among the people Cycles shows. */
export function TodayPanel({ state, today, onOpen, onRetry, onSignInAgain }: Props): ReactElement {
  const title = "Today";
  const icon = <CyclesIcon />;
  switch (state.kind) {
    case "loading":
      return (
        <Panel title={title}>
          <div className="flex justify-center py-10">
            <Loader label="Loading the absences" showLabel />
          </div>
        </Panel>
      );
    case "locked":
      return (
        <StatePanel
          title={title}
          icon={icon}
          label="Cycles is locked"
          text="Sign in again to unlock the absences."
        >
          <Button onClick={onSignInAgain}>Sign in again</Button>
        </StatePanel>
      );
    case "disconnected":
      return (
        <StatePanel
          title={title}
          icon={icon}
          label="The absences are not connected"
          error={!!state.error}
          text={state.error}
        >
          <Button onClick={onOpen}>Connect in Cycles</Button>
        </StatePanel>
      );
    case "error":
      return (
        <StatePanel
          title={title}
          icon={icon}
          label="The absences could not be loaded"
          error
          text={state.message}
        >
          <Button onClick={onRetry}>Retry</Button>
        </StatePanel>
      );
    case "no-one":
      return (
        <StatePanel title={title} icon={icon} label="No one is shown in Cycles">
          <Button onClick={onOpen}>Choose people in Cycles</Button>
        </StatePanel>
      );
    case "ready":
      return (
        <Panel title={title}>
          <div className="flex flex-col gap-5">
            {state.failure && <RefreshFailed message={state.failure} onRetry={onRetry} />}
            <p className="text-[20px] leading-tight">{format(LONG, today)}</p>
            <section className="flex flex-col gap-2">
              <h4 className="plabel-sm">Away · {state.now.length}</h4>
              {state.now.length > 0 ? (
                <Ledger
                  entries={state.now.map((s) => ({ label: s.person, value: nowText(s, today) }))}
                />
              ) : (
                <p className="text-[16px]">No one is away.</p>
              )}
            </section>
            <section className="flex flex-col gap-2">
              <h4 className="plabel-sm">Next 7 days · {state.next.length}</h4>
              {state.next.length > 0 ? (
                <Ledger
                  entries={state.next.map((s) => ({
                    key: `${s.person} ${s.start}`,
                    label: s.person,
                    value: nextText(s),
                  }))}
                />
              ) : (
                <p className="text-[16px]">No absence starts.</p>
              )}
            </section>
            <div>
              <Button size="sm" onClick={onOpen}>
                Open Cycles
              </Button>
            </div>
          </div>
        </Panel>
      );
  }
}
