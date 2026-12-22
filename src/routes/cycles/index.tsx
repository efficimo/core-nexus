import { type CyclesState, CyclesView } from "@core-nexus/components/cycles/CyclesView";
import { WorkerConnectDialog } from "@core-nexus/components/cycles/WorkerConnectDialog";
import { WorkerDisconnectDialog } from "@core-nexus/components/cycles/WorkerDisconnectDialog";
import { errorMessage } from "@core-nexus/components/domain/errorMessage";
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
  teamsQueryOptions,
  usePayfit,
  WorkerAuthError,
  type WorkerConfig,
  writeShown,
} from "@core-nexus/integrations/payfit";
import { coverageOf } from "@core-nexus/integrations/payfit/coverage";
import { describeSubscription, subscriptionOf } from "@core-nexus/integrations/payfit/subscription";
import { type UseQueryResult, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";

export const Route = createFileRoute("/cycles/")({
  component: Cycles,
});

function Cycles() {
  const worker = usePayfit();
  const queryClient = useQueryClient();
  const signOut = useSignOut();
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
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
    combine: useCallback(
      (results: UseQueryResult<Absence[]>[]) => {
        // An absence across two blocks comes in both: once, by its UID.
        const byUid = new Map<string, Absence>();
        for (const r of results) for (const a of r.data ?? []) byUid.set(a.uid, a);
        const errors = results.flatMap((r) => r.error ?? []);
        return {
          data: [...byUid.values()],
          coverage: coverageOf(blocks, results),
          fetching: results.some((r) => r.isFetching),
          // A refused token comes first: it is the one that disconnects.
          error: errors.find((e) => e instanceof WorkerAuthError) ?? errors[0] ?? null,
        };
      },
      [blocks],
    ),
  });
  // Set by the first block that arrives, for good: the calendar then stays,
  // wherever it is scrolled, and says itself which months are not there.
  const [opened, setOpened] = useState(false);
  if (!opened && absences.coverage.loaded.length > 0) setOpened(true);

  const changeShown = (next: string[] | null) => {
    writeShown(next);
    setShown(next);
  };
  // Another connection (token, admin token): everything fetched again, the queries on screen included.
  const forget = () => queryClient.resetQueries({ queryKey: ["payfit"] });
  const retry = () =>
    queryClient.refetchQueries({
      queryKey: ["payfit"],
      type: "active",
      predicate: (q) => q.state.status === "error",
    });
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
      .catch((e: unknown) => setSubmitError(errorMessage(e)))
      .finally(() => setBusy(false));
  };
  const disconnect = () => {
    setConfirming(false);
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
  // What the subscription link holds for the people shown, and a name to start from; null: no one.
  const subscription = useMemo(() => {
    if (!people.data) return null;
    const what = subscriptionOf(shown, people.data, teams.data ?? {});
    return what && { what, draft: describeSubscription(what) };
  }, [shown, people.data, teams.data]);
  const onCopySubscription = async (name: string) => {
    if (!worker.config || !subscription) return;
    try {
      await navigator.clipboard.writeText(
        subscriptionUrl(worker.config, { ...subscription.what, name }),
      );
    } catch {
      throw new Error("The link could not be copied: the browser refused the clipboard.");
    }
    toast({ title: "ICS link copied", body: name, tone: "success" });
  };

  const failure =
    absences.error instanceof WorkerAuthError ? absences.error : (people.error ?? absences.error);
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
        // The data first: a failure takes the page only when there is nothing to show.
        if (!people.data || !opened) {
          if (failure) return { kind: "error", message: errorMessage(failure) };
          return people.data
            ? { kind: "loading" }
            : { kind: "loading", label: "Loading the people" };
        }
        return {
          kind: "connected",
          people: people.data,
          absences: absences.data,
          coverage: absences.coverage,
          failure: failure && errorMessage(failure),
          refreshing: absences.fetching || people.isFetching,
          workerUrl: worker.workerUrl ?? undefined,
          teams: teams.data,
          teamsNote: teams.error
            ? `The teams could not be read: ${errorMessage(teams.error)}`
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
        onRetry={retry}
        onDisconnect={() => setConfirming(true)}
        onSignInAgain={signOut}
        onMonthsChange={onMonthsChange}
        subscription={subscription?.draft ?? null}
        onCopySubscription={onCopySubscription}
        onSaveTeam={onSaveTeam}
        onDeleteTeam={onDeleteTeam}
      />
      <WorkerDisconnectDialog
        open={confirming}
        onOpenChange={setConfirming}
        onConfirm={disconnect}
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
