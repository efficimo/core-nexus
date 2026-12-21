import { type CyclesState, CyclesView } from "@core-nexus/components/cycles/CyclesView";
import { WorkerConnectDialog } from "@core-nexus/components/cycles/WorkerConnectDialog";
import { useSignOut } from "@core-nexus/components/layout/useSignOut";
import { toast } from "@core-nexus/ds";
import {
  type Absence,
  absencesQueryOptions,
  addMonths,
  blocksBetween,
  connectPayfit,
  dayOf,
  deleteTeam,
  disconnectPayfit,
  type Month,
  peopleQueryOptions,
  readShown,
  saveTeam,
  subscriptionUrl,
  type Teams,
  teamsQueryOptions,
  usePayfit,
  WorkerAuthError,
  type WorkerConfig,
  writeShown,
} from "@core-nexus/integrations/payfit";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";

export const Route = createFileRoute("/cycles/")({
  component: Cycles,
});

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * What the subscription URL asks for: everyone; else, when the people shown
 * are exactly some teams (as far as the feed knows them), those teams, so
 * the subscription follows their changes; else the names.
 */
function subscriptionOf(
  shown: readonly string[] | null,
  people: readonly string[],
  teams: Teams,
): { teams?: string[]; people?: string[] } {
  if (shown === null) return {};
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

function Cycles() {
  const worker = usePayfit();
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [shown, setShown] = useState<string[] | null>(() => readShown());
  const today = dayOf(new Date());

  const people = useQuery(peopleQueryOptions(worker.config));
  const teams = useQuery(teamsQueryOptions(worker.config));

  // The months the calendar draws, by blocks of three: each block fetched once, from and to.
  const thisMonth = today.slice(0, 7) as Month;
  const [drawn, setDrawn] = useState({
    first: addMonths(thisMonth, -1),
    last: addMonths(thisMonth, 1),
  });
  const onMonthsChange = useCallback((first: Month, last: Month) => {
    setDrawn((d) => (d.first === first && d.last === last ? d : { first, last }));
  }, []);
  const blocks = useMemo(() => blocksBetween(drawn.first, drawn.last), [drawn]);
  const absences = useQueries({
    queries: blocks.map((b) => absencesQueryOptions(worker.config, b)),
    combine: (results) => {
      // An absence across two blocks comes in both: once, by its UID.
      const byUid = new Map<string, Absence>();
      for (const r of results) for (const a of r.data ?? []) byUid.set(a.uid, a);
      return {
        data: [...byUid.values()],
        fetching: results.some((r) => r.isFetching),
        ready: results.some((r) => r.data),
        error: results.find((r) => r.error)?.error ?? null,
      };
    },
  });

  const changeShown = (next: string[] | null) => {
    writeShown(next);
    setShown(next);
  };
  // Another connection (token, admin token): everything fetched again, the queries on screen included.
  const forget = () => queryClient.resetQueries({ queryKey: ["payfit"] });
  const openDialog = () => {
    setSubmitError(null);
    setDialog(true);
  };
  const submit = (config: WorkerConfig) => {
    setBusy(true);
    setSubmitError(null);
    connectPayfit(config)
      .then(() => {
        forget();
        setDialog(false);
      })
      .catch((e: unknown) => setSubmitError(message(e)))
      .finally(() => setBusy(false));
  };
  const disconnect = () => {
    disconnectPayfit();
    forget();
  };
  const refreshTeams = () => queryClient.invalidateQueries({ queryKey: ["payfit", "teams"] });
  const onSaveTeam = async (id: string, members: string[]) => {
    if (!worker.config) return;
    const { notInFeed } = await saveTeam(worker.config, id, members);
    await refreshTeams();
    toast({
      title: `Team ${id} saved`,
      body: notInFeed.length
        ? `Not in the feed yet: ${notInFeed.join(", ")}.`
        : `${members.length} members. Everyone with the token sees the change within a minute.`,
      tone: notInFeed.length ? "warning" : "success",
    });
  };
  const onDeleteTeam = async (id: string) => {
    if (!worker.config) return;
    await deleteTeam(worker.config, id);
    await refreshTeams();
    toast({ title: `Team ${id} deleted`, tone: "success" });
  };
  const onCopySubscription = () => {
    if (!worker.config || !people.data) return;
    const what = subscriptionOf(shown, people.data, teams.data ?? {});
    const name = what.teams ? `Absences ${what.teams.join(", ")}` : "Absences PayFit";
    navigator.clipboard
      .writeText(subscriptionUrl(worker.config, { ...what, name }))
      .then(() =>
        toast({
          title: "ICS link copied",
          body: `${what.teams ? `Teams ${what.teams.join(", ")}` : what.people ? `${what.people.length} people` : "Everyone"}. Paste it in your calendar app (Google: Other calendars, From URL). It holds the token: never share it outside the team.`,
          tone: "warning",
          duration: 200,
        }),
      )
      .catch(() => toast({ title: "The link could not be copied", tone: "error" }));
  };

  const failure = people.error ?? absences.error;
  const state: CyclesState = (() => {
    switch (worker.status) {
      case "loading":
        return { kind: "loading" };
      case "locked":
        return { kind: "locked" };
      case "disconnected":
        return { kind: "disconnected" };
      case "connected":
        if (failure instanceof WorkerAuthError)
          return { kind: "disconnected", error: failure.message };
        if (failure) return { kind: "error", message: message(failure) };
        if (!people.data) return { kind: "loading", label: "Loading the people" };
        if (!absences.ready) return { kind: "loading" };
        return {
          kind: "connected",
          people: people.data,
          absences: absences.data,
          refreshing: absences.fetching,
          workerUrl: worker.workerUrl ?? undefined,
          teams: teams.data,
          teamsNote: teams.error
            ? `The teams could not be read: ${message(teams.error)}`
            : teams.isPending
              ? "Loading the teams…"
              : undefined,
          admin: !!worker.config?.adminToken,
        };
    }
  })();

  return (
    <>
      <CyclesView
        state={state}
        today={today}
        shown={shown}
        onShownChange={changeShown}
        onConnect={openDialog}
        onReconnect={openDialog}
        onDisconnect={disconnect}
        onSignInAgain={signOut}
        onMonthsChange={onMonthsChange}
        onCopySubscription={onCopySubscription}
        onSaveTeam={onSaveTeam}
        onDeleteTeam={onDeleteTeam}
      />
      <WorkerConnectDialog
        open={dialog}
        onOpenChange={(o) => {
          if (!busy) setDialog(o);
        }}
        workerUrl={worker.workerUrl}
        busy={busy}
        error={submitError}
        onSubmit={submit}
      />
    </>
  );
}
