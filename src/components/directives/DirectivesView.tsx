import { RefreshFailed } from "@core-nexus/components/domain/RefreshFailed";
import { StatePanel } from "@core-nexus/components/domain/StatePanel";
import { DirectivesIcon } from "@core-nexus/components/icons/navIcons";
import { Button, ICONS, Loader, Panel, PixelIcon, Select, Tag } from "@core-nexus/ds";
import {
  type Agile,
  type Board,
  boardFieldNames,
  type Card,
  DEFAULT_CARD_FIELDS,
  type InstanceConfig,
  type LiveStatus,
} from "@core-nexus/integrations/youtrack";
import { type ReactElement, useState } from "react";
import { BoardSettingsDrawer } from "./BoardSettingsDrawer";
import { BoardView } from "./BoardView";
import { IssueDialog, type IssueState } from "./IssueDialog";
import { YouTrackSettingsDrawer } from "./YouTrackSettingsDrawer";

/** The board shown under the selector: loading, failed or ready. */
export type BoardState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; board: Board };

/** What the Directives page shows: one state of the YouTrack connection. */
export type DirectivesState =
  | { kind: "loading"; label?: string }
  | { kind: "locked" }
  | { kind: "disconnected"; error?: string | null }
  | { kind: "error"; message: string }
  | {
      kind: "connected";
      /** The starred boards, by name: the selector's options. */
      favorites: Agile[];
      selectedId?: string;
      board?: BoardState;
      instance?: InstanceConfig | null;
      /** The last refresh failed, for this reason: what is shown may be out of date. */
      failure?: string | null;
      /** Fetching the board again. */
      refreshing?: boolean;
    };

type Props = {
  state: DirectivesState;
  /** Opens the connection dialog. */
  onConnect?: () => void;
  /** Drops the current connection and opens the dialog, prefilled. */
  onReconnect?: () => void;
  /** Fetches again what failed. */
  onRetry?: () => void;
  /** Asks to confirm the disconnection. */
  onDisconnect?: () => void;
  /** Signs out of Core Nexus (locked: the YouTrack key needs the password). */
  onSignInAgain?: () => void;
  /** Another starred board picked in the selector. */
  onSelectBoard?: (agileId: string) => void;
  /** The fields shown on the cards of the selected board. */
  cardFields?: readonly string[];
  onCardFieldsChange?: (fields: string[]) => void;
  /** The fields of an issue's dialog for this board; null: all of them. */
  dialogFields?: readonly string[] | null;
  onDialogFieldsChange?: (fields: string[]) => void;
  /** The board's live events: live, reconnecting, or off. */
  live?: LiveStatus;
  /** A click on a card. */
  onOpenIssue?: (card: Card) => void;
  /** The issue whose detail is open, if any. */
  issue?: IssueState;
  onCloseIssue?: () => void;
};

/**
 * The Directives page, without its data: a selector of the starred YouTrack
 * boards (top left), the chosen board as YouTrack shows it (its query, its
 * columns, its swimlanes), and the connection's actions (top right); or the
 * state of the connection when there is no board to show. The route
 * (routes/directives) feeds it; the stories show each state.
 */
export function DirectivesView({
  state,
  onConnect,
  onReconnect,
  onRetry,
  onDisconnect,
  onSignInAgain,
  onSelectBoard,
  cardFields = DEFAULT_CARD_FIELDS,
  onCardFieldsChange,
  dialogFields = null,
  onDialogFieldsChange,
  live = "off",
  onOpenIssue,
  issue,
  onCloseIssue,
}: Props): ReactElement {
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const [youtrackOpen, setYoutrackOpen] = useState(false);
  const ready =
    state.kind === "connected" && state.board?.status === "ready" ? state.board.board : null;
  const reconnect = (
    <Button size="sm" onClick={onReconnect}>
      Reconnect
    </Button>
  );
  const actions =
    state.kind === "connected" ? (
      <Button
        size="sm"
        variant="ghost"
        aria-haspopup="dialog"
        onClick={() => setYoutrackOpen(true)}
      >
        <span className="flex items-center gap-2">
          <PixelIcon def={ICONS.settings} scale={1} />
          YouTrack settings
        </span>
      </Button>
    ) : state.kind === "error" ? (
      reconnect
    ) : null;
  const selector = state.kind === "connected" && state.favorites.length > 0 && (
    <div className="flex items-center gap-3">
      <div className="w-[320px] max-w-full">
        <Select
          aria-label="Board"
          value={state.selectedId}
          onChange={(e) => onSelectBoard?.(e.target.value)}
          options={state.favorites.map((b) => ({ value: b.id, label: b.name }))}
        />
      </div>
      {ready && (
        <Button size="sm" variant="ghost" onClick={() => setFieldsOpen(true)}>
          Board settings
        </Button>
      )}
      {ready && live === "live" && (
        <span title="Updated as soon as YouTrack changes">
          <Tag dot="blink">Live</Tag>
        </span>
      )}
      {ready && live === "connecting" && (
        <span title="Live events reconnecting; the board still refreshes every minute">
          <Tag variant="outline">Reconnecting</Tag>
        </span>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {(selector || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>{selector}</div>
          <div className="flex flex-wrap justify-end gap-3">{actions}</div>
        </div>
      )}
      {state.kind === "connected" && (
        <YouTrackSettingsDrawer
          open={youtrackOpen}
          onOpenChange={setYoutrackOpen}
          instance={state.instance ?? undefined}
          onReconnect={onReconnect}
          onDisconnect={onDisconnect}
        />
      )}
      {state.kind === "connected" && state.failure && (
        <RefreshFailed message={state.failure} busy={state.refreshing} onRetry={onRetry} />
      )}
      <Body
        state={state}
        onConnect={onConnect}
        onRetry={onRetry}
        onSignInAgain={onSignInAgain}
        cardFields={cardFields}
        onOpenIssue={onOpenIssue}
      />
      <IssueDialog
        state={issue}
        onClose={() => onCloseIssue?.()}
        youtrackUrl={state.kind === "connected" ? state.instance?.youtrackUrl : undefined}
        fields={dialogFields}
      />
      {ready && (
        <BoardSettingsDrawer
          open={fieldsOpen}
          onOpenChange={setFieldsOpen}
          boardName={
            state.kind === "connected"
              ? state.favorites.find((b) => b.id === state.selectedId)?.name
              : undefined
          }
          available={boardFieldNames(ready)}
          cardFields={cardFields}
          onCardFieldsChange={(f) => onCardFieldsChange?.(f)}
          dialogFields={dialogFields}
          onDialogFieldsChange={(f) => onDialogFieldsChange?.(f)}
        />
      )}
    </div>
  );
}

function Body({
  state,
  onConnect,
  onRetry,
  onSignInAgain,
  cardFields,
  onOpenIssue,
}: Pick<Props, "state" | "onConnect" | "onRetry" | "onSignInAgain" | "onOpenIssue"> & {
  cardFields: readonly string[];
}): ReactElement {
  switch (state.kind) {
    case "loading":
      return <Loading label={state.label ?? "Loading YouTrack"} />;
    case "locked":
      return (
        <StatePanel
          title="Directives"
          icon={<DirectivesIcon />}
          label="YouTrack is locked"
          text="This session was opened without the key that guards the YouTrack connection: it is unlocked by your password. Sign in again to connect YouTrack."
        >
          <Button onClick={onSignInAgain}>Sign in again</Button>
        </StatePanel>
      );
    case "disconnected":
      return (
        <StatePanel
          title="Directives"
          icon={<DirectivesIcon />}
          label="YouTrack is not connected"
          error={!!state.error}
          text={state.error}
        >
          <Button onClick={onConnect}>Connect YouTrack</Button>
        </StatePanel>
      );
    case "error":
      return (
        <StatePanel
          title="Directives"
          icon={<DirectivesIcon />}
          label="The boards could not be loaded"
          error
          text={state.message}
        >
          <Button onClick={onRetry}>Retry</Button>
        </StatePanel>
      );
    case "connected":
      if (state.favorites.length === 0) {
        return (
          <StatePanel
            title="Directives"
            icon={<DirectivesIcon />}
            label="No starred board"
            text="Star a board in YouTrack (Agile Boards, the star next to its name): only starred boards are offered here."
          />
        );
      }
      if (!state.board || state.board.status === "loading")
        return <Loading label="Loading board" />;
      if (state.board.status === "error") {
        return (
          <StatePanel
            title="Directives"
            icon={<DirectivesIcon />}
            label="The board could not be loaded"
            error
            text={state.board.message}
          >
            <Button onClick={onRetry}>Retry</Button>
          </StatePanel>
        );
      }
      return (
        <BoardView
          // Another board starts afresh: no diff against the previous one.
          key={state.selectedId}
          board={state.board.board}
          youtrackUrl={state.instance?.youtrackUrl}
          cardFields={cardFields}
          onOpenIssue={onOpenIssue}
        />
      );
  }
}

function Loading({ label }: { label: string }): ReactElement {
  return (
    <Panel title="Directives">
      <div className="flex justify-center py-10">
        <Loader label={label} showLabel />
      </div>
    </Panel>
  );
}
