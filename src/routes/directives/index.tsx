import { ConnectDialog } from "@core-nexus/components/directives/ConnectDialog";
import {
  type DirectivesState,
  DirectivesView,
} from "@core-nexus/components/directives/DirectivesView";
import type { IssueState } from "@core-nexus/components/directives/IssueDialog";
import { YouTrackDisconnectDialog } from "@core-nexus/components/directives/YouTrackDisconnectDialog";
import { errorMessage } from "@core-nexus/components/domain/errorMessage";
import { useSignOut } from "@core-nexus/components/layout/useSignOut";
import {
  boardQueryOptions,
  boardsQueryOptions,
  type Card,
  connectYouTrack,
  disconnectYouTrack,
  type InstanceConfig,
  issueQueryOptions,
  pickBoard,
  readCardFields,
  readDialogFields,
  readSelectedBoard,
  reconnectYouTrack,
  useBoardLive,
  useYouTrack,
  writeCardFields,
  writeDialogFields,
  writeSelectedBoard,
} from "@core-nexus/integrations/youtrack";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/directives/")({
  // The board shown: ?board=<agile id>, so a board can be bookmarked; default, the first star.
  validateSearch: (search: Record<string, unknown>): { board?: string } =>
    typeof search.board === "string" ? { board: search.board } : {},
  component: Directives,
});

/** A fetch that never got an answer is a TypeError: network, or CORS. */
function describe(e: unknown): string {
  if (e instanceof TypeError) {
    return "YouTrack cannot be reached: network, or this origin is missing from YouTrack's Resource Sharing.";
  }
  return errorMessage(e);
}

function Directives() {
  const yt = useYouTrack();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  /** Reconnect: the dropped connection's configuration, in memory for the dialog only. */
  const [draft, setDraft] = useState<InstanceConfig | null>(null);
  const signOut = useSignOut();
  const boards = useQuery({ ...boardsQueryOptions(), enabled: yt.status === "connected" });
  const favorites = boards.data?.filter((b) => b.favorite) ?? [];
  const { board: wanted } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const selectedId = pickBoard(
    favorites.map((b) => b.id),
    wanted,
    readSelectedBoard(),
  );
  // The board shown is kept: the next visit opens it again.
  useEffect(() => {
    if (selectedId) writeSelectedBoard(selectedId);
  }, [selectedId]);
  const board = useQuery({
    ...boardQueryOptions(selectedId ?? ""),
    enabled: yt.status === "connected" && !!selectedId,
  });
  const [opened, setOpened] = useState<Card | null>(null);
  const issue = useQuery({
    ...issueQueryOptions(opened?.idReadable ?? ""),
    enabled: yt.status === "connected" && !!opened,
  });
  const issueState: IssueState | undefined = !opened
    ? undefined
    : issue.data
      ? { status: "ready", issue: issue.data }
      : issue.isError
        ? {
            status: "error",
            idReadable: opened.idReadable,
            summary: opened.summary,
            message: describe(issue.error),
          }
        : { status: "loading", idReadable: opened.idReadable, summary: opened.summary };
  const live = useBoardLive(selectedId, yt.status === "connected" && !!board.data, () => {
    void board.refetch();
    // The open detail follows the board.
    if (opened) void issue.refetch();
  });
  const [cardFields, setCardFields] = useState<string[]>([]);
  const [dialogFields, setDialogFields] = useState<string[] | null>(null);
  useEffect(() => {
    if (!selectedId) return;
    setCardFields(readCardFields(selectedId));
    setDialogFields(readDialogFields(selectedId));
  }, [selectedId]);
  const changeCardFields = (fields: string[]) => {
    if (!selectedId) return;
    writeCardFields(selectedId, fields);
    setCardFields(fields);
  };
  const changeDialogFields = (fields: string[]) => {
    if (!selectedId) return;
    writeDialogFields(selectedId, fields);
    setDialogFields(fields);
  };

  const openDialog = () => {
    setSubmitError(null);
    setDialog(true);
  };
  const forget = () => queryClient.removeQueries({ queryKey: ["youtrack"] });
  const reconnect = () => {
    setDraft(reconnectYouTrack() ?? yt.instance);
    forget();
    openDialog();
  };
  const submit = (config: InstanceConfig) => {
    setBusy(true);
    setSubmitError(null);
    // On success the page leaves for Hub; only a failure comes back here.
    connectYouTrack(config).catch((e: unknown) => {
      setBusy(false);
      setSubmitError(describe(e));
    });
  };
  // Back from Hub with the browser's Back button: the page comes out of the
  // back/forward cache as it was left, still busy leaving.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  const disconnect = () => {
    setConfirming(false);
    disconnectYouTrack();
    forget();
  };

  const refreshError = (board.data && board.error) || (boards.data && boards.error);
  const retry = () =>
    queryClient.refetchQueries({
      queryKey: ["youtrack"],
      type: "active",
      predicate: (q) => q.state.status === "error",
    });

  const state: DirectivesState = (() => {
    switch (yt.status) {
      case "loading":
        return { kind: "loading" };
      case "locked":
        return { kind: "locked" };
      case "disconnected":
        return { kind: "disconnected", error: yt.error };
      case "connected":
        // The data first: a refresh that fails leaves them on screen, and says so.
        if (!boards.data) {
          return boards.isError
            ? { kind: "error", message: describe(boards.error) }
            : { kind: "loading", label: "Loading boards" };
        }
        return {
          kind: "connected",
          favorites,
          selectedId,
          instance: yt.instance,
          board: board.data
            ? { status: "ready", board: board.data }
            : board.isError
              ? { status: "error", message: describe(board.error) }
              : { status: "loading" },
          failure: refreshError ? describe(refreshError) : null,
          refreshing: boards.isFetching || board.isFetching,
        };
    }
  })();

  return (
    <>
      <DirectivesView
        state={state}
        onConnect={openDialog}
        onReconnect={reconnect}
        onRetry={retry}
        onDisconnect={() => setConfirming(true)}
        onSignInAgain={signOut}
        onSelectBoard={(id) => navigate({ search: { board: id } })}
        cardFields={cardFields}
        onCardFieldsChange={changeCardFields}
        dialogFields={dialogFields}
        onDialogFieldsChange={changeDialogFields}
        live={live}
        onOpenIssue={setOpened}
        issue={issueState}
        onCloseIssue={() => setOpened(null)}
      />
      <YouTrackDisconnectDialog
        open={confirming}
        onOpenChange={setConfirming}
        onConfirm={disconnect}
      />
      <ConnectDialog
        open={dialog}
        onOpenChange={(o) => {
          if (busy) return;
          setDialog(o);
          // Cancelled: the draft goes; the user stays disconnected.
          if (!o) setDraft(null);
        }}
        initial={draft ?? yt.instance}
        busy={busy}
        error={submitError}
        onSubmit={submit}
      />
    </>
  );
}
