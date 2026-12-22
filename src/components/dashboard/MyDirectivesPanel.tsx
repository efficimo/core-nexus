import { RefreshFailed } from "@core-nexus/components/domain/RefreshFailed";
import { StatePanel } from "@core-nexus/components/domain/StatePanel";
import { DirectivesIcon } from "@core-nexus/components/icons/navIcons";
import { Button, ListRow, Loader, Panel } from "@core-nexus/ds";
import type { Card, MyCards } from "@core-nexus/integrations/youtrack";
import type { ReactElement } from "react";

/** The user's cards on their board: one state of the YouTrack connection. */
export type MyDirectivesState =
  | { kind: "loading" }
  | { kind: "locked" }
  | { kind: "disconnected"; error?: string }
  | { kind: "error"; message: string }
  /** No board is starred in YouTrack. */
  | { kind: "no-board" }
  | {
      kind: "ready";
      boardName: string;
      cards: MyCards;
      /** The last refresh failed, for this reason. */
      failure?: string;
    };

type Props = {
  state: MyDirectivesState;
  /** Goes to Directives: the board, and its connection. */
  onOpen: () => void;
  onOpenIssue: (card: Card) => void;
  onRetry?: () => void;
  onSignInAgain?: () => void;
};

/** What the user has to do: their cards on the board last shown in Directives, by column. */
export function MyDirectivesPanel({
  state,
  onOpen,
  onOpenIssue,
  onRetry,
  onSignInAgain,
}: Props): ReactElement {
  const title = "My Directives";
  const icon = <DirectivesIcon />;
  switch (state.kind) {
    case "loading":
      return (
        <Panel title={title}>
          <div className="flex justify-center py-10">
            <Loader label="Loading the board" showLabel />
          </div>
        </Panel>
      );
    case "locked":
      return (
        <StatePanel
          title={title}
          icon={icon}
          label="YouTrack is locked"
          text="Sign in again to unlock YouTrack."
        >
          <Button onClick={onSignInAgain}>Sign in again</Button>
        </StatePanel>
      );
    case "disconnected":
      return (
        <StatePanel
          title={title}
          icon={icon}
          label="YouTrack is not connected"
          error={!!state.error}
          text={state.error}
        >
          <Button onClick={onOpen}>Connect in Directives</Button>
        </StatePanel>
      );
    case "error":
      return (
        <StatePanel
          title={title}
          icon={icon}
          label="The board could not be loaded"
          error
          text={state.message}
        >
          <Button onClick={onRetry}>Retry</Button>
        </StatePanel>
      );
    case "no-board":
      return (
        <StatePanel
          title={title}
          icon={icon}
          label="No starred board"
          text="Star a board in YouTrack (Agile Boards, the star next to its name) to see your cards here."
        />
      );
    case "ready": {
      const { columns, partial } = state.cards;
      return (
        <Panel title={title} flush>
          <div className="flex flex-col gap-3 px-5 pt-2 pb-3">
            {state.failure && <RefreshFailed message={state.failure} onRetry={onRetry} />}
            <p className="text-[20px] leading-tight">{state.boardName}</p>
            {columns.length === 0 && (
              <p className="text-[16px]">
                {partial
                  ? "None of the cards YouTrack sent is yours."
                  : "Nothing left to do on this board."}
              </p>
            )}
          </div>
          {columns.map((column) => (
            <section key={column.id}>
              <h4 className="plabel-sm px-5 pt-3 pb-2">
                {column.title} · {column.cards.length}
              </h4>
              {column.cards.map((card) => (
                <ListRow
                  key={card.id}
                  label={card.summary}
                  sub={card.idReadable}
                  onClick={() => onOpenIssue(card)}
                />
              ))}
            </section>
          ))}
          <div className="flex flex-col items-start gap-3 px-5 pt-4 pb-5">
            {partial && (
              <p className="text-[15px]">
                The board is too long for YouTrack to send whole: other cards may be yours.
              </p>
            )}
            <Button size="sm" onClick={onOpen}>
              Open Directives
            </Button>
          </div>
        </Panel>
      );
    }
  }
}
