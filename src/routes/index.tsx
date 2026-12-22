import { DashboardView } from "@core-nexus/components/dashboard/DashboardView";
import { ImplantsPanel } from "@core-nexus/components/dashboard/ImplantsPanel";
import {
  MyDirectivesPanel,
  type MyDirectivesState,
} from "@core-nexus/components/dashboard/MyDirectivesPanel";
import { TodayPanel, type TodayState } from "@core-nexus/components/dashboard/TodayPanel";
import { IssueDialog, type IssueState } from "@core-nexus/components/directives/IssueDialog";
import { useSignOut } from "@core-nexus/components/layout/useSignOut";
import { implantsQueryOptions } from "@core-nexus/data/queries";
import {
  absencesQueryOptions,
  addDays,
  awayAround,
  blocksBetween,
  dayOf,
  monthOf,
  readShown,
  usePayfit,
  WorkerAuthError,
} from "@core-nexus/integrations/payfit";
import {
  boardQueryOptions,
  boardsQueryOptions,
  type Card,
  cardsOf,
  describeError,
  issueQueryOptions,
  meQueryOptions,
  pickBoard,
  readDialogFields,
  readSelectedBoard,
  useYouTrack,
} from "@core-nexus/integrations/youtrack";
import { errorMessage } from "@core-nexus/utils/errorMessage";
import { useQueries, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";

export const Route = createFileRoute("/")({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(implantsQueryOptions()),
  component: Dashboard,
});

function Dashboard() {
  const { data: implants } = useSuspenseQuery(implantsQueryOptions());
  return (
    <DashboardView
      today={<Today />}
      directives={<MyDirectives />}
      implants={<ImplantsPanel implants={implants} />}
    />
  );
}

/** Fetches again what failed, of one integration. */
function useRetry(key: "payfit" | "youtrack"): () => void {
  const queryClient = useQueryClient();
  return () =>
    void queryClient.refetchQueries({
      queryKey: [key],
      type: "active",
      predicate: (q) => q.state.status === "error",
    });
}

function Today(): ReactElement {
  const worker = usePayfit();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const retry = useRetry("payfit");
  const [shown] = useState(readShown);
  const today = dayOf(new Date());
  // The same blocks as the calendar of Cycles: fetched once for both.
  const blocks = blocksBetween(monthOf(today), monthOf(addDays(today, 7)));
  const absences = useQueries({
    queries: blocks.map((b) => absencesQueryOptions(worker.config, b)),
  });

  const state: TodayState = (() => {
    if (worker.status !== "connected") return { kind: worker.status };
    const errors = absences.flatMap((q) => q.error ?? []);
    const refused = errors.find((e) => e instanceof WorkerAuthError);
    if (refused) return { kind: "disconnected", error: refused.message };
    if (shown?.length === 0) return { kind: "no-one" };
    const failure = errors[0] && errorMessage(errors[0]);
    if (absences.some((q) => !q.data)) {
      return failure ? { kind: "error", message: failure } : { kind: "loading" };
    }
    // An absence across two blocks comes in both: once, by its UID.
    const byUid = new Map(absences.flatMap((q) => q.data ?? []).map((a) => [a.uid, a]));
    const away = awayAround([...byUid.values()], shown && new Set(shown), today);
    return { kind: "ready", ...away, failure };
  })();

  return (
    <TodayPanel
      state={state}
      today={today}
      onOpen={() => void navigate({ to: "/cycles" })}
      onRetry={retry}
      onSignInAgain={signOut}
    />
  );
}

function MyDirectives(): ReactElement {
  const yt = useYouTrack();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const retry = useRetry("youtrack");
  const enabled = yt.status === "connected";
  const me = useQuery({ ...meQueryOptions(), enabled });
  const boards = useQuery({ ...boardsQueryOptions(), enabled });
  const favorites = boards.data?.filter((b) => b.favorite) ?? [];
  const boardId = pickBoard(
    favorites.map((b) => b.id),
    undefined,
    readSelectedBoard(),
  );
  const board = useQuery({ ...boardQueryOptions(boardId ?? ""), enabled: enabled && !!boardId });
  const [opened, setOpened] = useState<Card | null>(null);
  const issue = useQuery({
    ...issueQueryOptions(opened?.idReadable ?? ""),
    enabled: enabled && !!opened,
  });

  const state: MyDirectivesState = (() => {
    if (yt.status === "disconnected") return { kind: "disconnected", error: yt.error ?? undefined };
    if (yt.status !== "connected") return { kind: yt.status };
    if (boards.data && !boardId) return { kind: "no-board" };
    const error = me.error ?? boards.error ?? board.error;
    const failure = error ? describeError(error) : undefined;
    if (!me.data || !boards.data || !board.data) {
      return failure ? { kind: "error", message: failure } : { kind: "loading" };
    }
    return {
      kind: "ready",
      boardName: favorites.find((b) => b.id === boardId)?.name ?? "",
      cards: cardsOf(board.data, me.data.login),
      failure,
    };
  })();
  const issueState: IssueState | undefined = !opened
    ? undefined
    : issue.data
      ? { status: "ready", issue: issue.data }
      : issue.isError
        ? {
            status: "error",
            idReadable: opened.idReadable,
            summary: opened.summary,
            message: describeError(issue.error),
          }
        : { status: "loading", idReadable: opened.idReadable, summary: opened.summary };

  return (
    <>
      <MyDirectivesPanel
        state={state}
        onOpen={() => void navigate({ to: "/directives" })}
        onOpenIssue={setOpened}
        onRetry={retry}
        onSignInAgain={signOut}
      />
      <IssueDialog
        state={issueState}
        onClose={() => setOpened(null)}
        youtrackUrl={yt.instance?.youtrackUrl}
        fields={boardId ? readDialogFields(boardId) : null}
      />
    </>
  );
}
