import { Crt, cx, Frame, ICONS, PixelIcon, pageHidden, Tag } from "@core-nexus/ds";
import {
  type Board,
  type BoardDiff,
  type BoardLane,
  type Card,
  linkLabel,
} from "@core-nexus/integrations/youtrack";
import {
  type CSSProperties,
  type ReactElement,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { addGhosts, boardChanges, drawnPlaces, type Ghost } from "./boardChanges";
import { waveInPlace } from "./waveInPlace";

/** Fixed: a long summary wraps in the card instead of widening the column. */
const COLUMN = "240px";
const COLLAPSED = "48px";

type Props = {
  board: Board;
  /** The instance, to link each card to its issue. */
  youtrackUrl?: string;
  /** The custom fields shown on the cards, in this order. */
  cardFields: readonly string[];
  /** A click on a card: its full detail. */
  onOpenIssue?: (card: Card) => void;
};

/** A card field: a link (a merge request…) shown short and opening it, the rest as text. */
function FieldTag({ value }: { value: string }): ReactElement {
  const label = linkLabel(value);
  if (!label) return <Tag variant="outline">{value}</Tag>;
  return (
    <a href={value} target="_blank" rel="noreferrer" className="hover:underline">
      <Tag variant="outline">{label}</Tag>
    </a>
  );
}

function CardView({
  card,
  youtrackUrl,
  fields,
  onOpen,
}: {
  card: Card;
  youtrackUrl?: string;
  fields: readonly string[];
  onOpen?: (card: Card) => void;
}): ReactElement {
  const shown = fields.filter((f) => card.fields[f]);
  const id = youtrackUrl ? (
    <a
      href={`${youtrackUrl}/issue/${card.idReadable}`}
      target="_blank"
      rel="noreferrer"
      className="underline-offset-2 hover:underline"
    >
      {card.idReadable}
    </a>
  ) : (
    card.idReadable
  );
  return (
    <Frame
      as="article"
      className={cx("flex flex-col gap-2 p-3 text-[15px]", onOpen && "cursor-pointer")}
      // The whole card opens the detail; the id stays a link to YouTrack.
      onClick={(e: ReactMouseEvent) => {
        if (onOpen && !(e.target as Element).closest("a")) onOpen(card);
      }}
    >
      <span className="plabel-sm opacity-80">{id}</span>
      {onOpen ? (
        <button
          type="button"
          title={card.summary}
          className="line-clamp-3 cursor-pointer text-left leading-snug [overflow-wrap:anywhere] hover:underline focus-visible:underline"
        >
          {card.summary}
        </button>
      ) : (
        <span title={card.summary} className="line-clamp-3 leading-snug [overflow-wrap:anywhere]">
          {card.summary}
        </span>
      )}
      {shown.length > 0 && (
        <span className="flex flex-wrap items-center gap-2">
          {shown.map((f) => (
            <span key={f} title={`${f}: ${card.fields[f]}`} className="max-w-full truncate">
              <FieldTag value={card.fields[f] ?? ""} />
            </span>
          ))}
        </span>
      )}
    </Frame>
  );
}

/**
 * A card that switches on as it mounts (cathode-ray, the Crt of the DS): a
 * new card, or one that moved here; the others show at once.
 */
function SwitchOn({ animate, children }: { animate: boolean; children: ReactNode }): ReactElement {
  // Decided at mount: a card already there is never wrapped in a Crt.
  const [animated] = useState(animate);
  if (!animated) return <>{children}</>;
  return (
    <Crt open appear>
      {children}
    </Crt>
  );
}

/**
 * A card still in its place whose content changed: the wave of stars
 * crosses it, once per change (`change` is a new value each time), as soon
 * as the board is `settled`: the cards that leave hold their room until
 * they are switched off, then the ones below move up.
 */
function Updated({
  change,
  settled,
  children,
}: {
  change: unknown;
  settled: boolean;
  children: ReactNode;
}): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = box.current?.firstElementChild;
    if (!change || !settled || !card) return;
    return waveInPlace(card);
  }, [change, settled]);
  return <div ref={box}>{children}</div>;
}

/** A card that went away: shown, then switched off, then gone. */
function SwitchOff({
  children,
  onGone,
}: {
  children: ReactNode;
  onGone: () => void;
}): ReactElement {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setOn(false));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <Crt open={on} onClosed={onGone}>
      {children}
    </Crt>
  );
}

/**
 * Reconciliation of successive versions of a board: React keeps the cards
 * that did not change; the diff says which ones switch on (new, changed,
 * moved in) and which ones switch off where they were (removed, moved out).
 */
function useBoardChanges(
  board: Board,
  folded: Readonly<Record<string, boolean>>,
): {
  diff: BoardDiff;
  ghosts: Ghost[];
  bury: (ghost: Ghost) => void;
} {
  // The diff is known in the render that brings the new board: a card that
  // must switch on mounts unlit. Kept per board, so a second render (strict
  // mode) does not diff the board against itself.
  const memo = useRef<{ board: Board; diff: BoardDiff } | null>(null);
  if (memo.current?.board !== board) {
    memo.current = { board, diff: boardChanges(memo.current?.board ?? null, board, pageHidden()) };
  }
  const diff = memo.current.diff;
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  // Before paint: the cards that left are back at once, to switch off there.
  useLayoutEffect(() => {
    if (diff.leaving.length) setGhosts((g) => addGhosts(g, diff.leaving));
  }, [diff]);
  // A ghost no longer drawn (its lane folded, its column gone) would never end: dropped.
  useLayoutEffect(() => {
    const drawn = drawnPlaces(board, folded);
    setGhosts((g) => (g.every(drawn) ? g : g.filter(drawn)));
  }, [board, folded]);
  const bury = (ghost: Ghost) => setGhosts((g) => g.filter((x) => x.key !== ghost.key));
  return { diff, ghosts, bury };
}

/**
 * A discreet delimiter on a cell's left, in the middle of the gap (12 px):
 * one screen pixel wide (under the --px grid, on purpose: a hairline),
 * dashed by --px, faint, the lane's height.
 */
function ColumnEdge(): ReactElement {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-[-6px] w-px -translate-x-1/2 opacity-40"
      style={{
        background:
          "repeating-linear-gradient(180deg, var(--paper) 0 var(--px), transparent 0 calc(2 * var(--px)))",
      }}
    />
  );
}

/**
 * A swimlane's title, at the top of its frame: the fold toggle and the title; the story's id opens its
 * dialog, as a card does. Without a card there is nothing to unfold: the title alone, no toggle.
 */
function LaneHeader({
  lane,
  count,
  open,
  onToggle,
  onOpenIssue,
}: {
  lane: BoardLane;
  count: number;
  open: boolean;
  onToggle: () => void;
  onOpenIssue?: (card: Card) => void;
}): ReactElement {
  const story = lane.issueId;
  const empty = count === 0;
  const title = (
    <>
      {/* Hidden, not gone, on an empty lane: the titles stay aligned. */}
      <PixelIcon
        def={ICONS[open ? "minus" : "plus"]}
        scale={2}
        className={cx("shrink-0", empty && "invisible")}
      />
      <span className="truncate font-bold">{lane.title}</span>
      <span className="shrink-0 opacity-70">· {count}</span>
    </>
  );
  return (
    <div className="flex items-center gap-3 text-[16px]">
      {empty ? (
        <div className="flex min-w-0 flex-1 items-center gap-3">{title}</div>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${open ? "Fold" : "Unfold"} ${lane.title}`}
          onClick={onToggle}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          {title}
        </button>
      )}
      {story &&
        (onOpenIssue ? (
          <button
            type="button"
            title={`Open ${story}`}
            onClick={() =>
              onOpenIssue({ id: story, idReadable: story, summary: lane.title, fields: {} })
            }
            className="plabel-sm shrink-0 cursor-pointer underline-offset-2 hover:underline focus-visible:underline"
          >
            {story}
          </button>
        ) : (
          <span className="plabel-sm shrink-0">{story}</span>
        ))}
    </div>
  );
}

/**
 * A YouTrack board as the agile shows it: its columns (collapsed ones kept
 * narrow), a row per swimlane (a story, or the cards without one), the cards
 * in their cells. Read only; each card links to its issue.
 */
export function BoardView({ board, youtrackUrl, cardFields, onOpenIssue }: Props): ReactElement {
  const [folded, setFolded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(board.lanes.map((l) => [l.id, l.collapsed])),
  );
  const { diff, ghosts, bury } = useBoardChanges(board, folded);
  const grid: CSSProperties = {
    display: "grid",
    gridTemplateColumns: board.columns.map((c) => (c.collapsed ? COLLAPSED : COLUMN)).join(" "),
    gap: "12px",
  };
  const columnCount = (id: string) =>
    board.lanes.reduce((n, l) => n + (l.cells[id]?.count ?? 0), 0);

  return (
    // One scroller for both axes, as high as the page leaves it (the page's
    // padding and its toolbar taken off): the headers stick to what scrolls,
    // and a wide board scrolls without the page.
    <div className="max-h-[calc(100dvh-var(--topbar-h)-var(--footer-h)-2*var(--content-p)-72px)] min-h-[320px] overflow-auto pb-2">
      <div className="flex min-w-max flex-col gap-4">
        {/* px-3: the swimlane frames pad their cards by as much: headers over their columns. */}
        <div style={grid} className="sticky top-0 z-10 bg-ink px-3 py-2">
          {board.columns.map((c) => (
            <div key={c.id} title={c.title} className="plabel-sm flex items-center gap-2 truncate">
              {c.collapsed ? (
                <span className="pband truncate">{c.title.slice(0, 2)}</span>
              ) : (
                <>
                  <span className="pband truncate">{c.title}</span>
                  <span className="opacity-70">{columnCount(c.id)}</span>
                </>
              )}
            </div>
          ))}
        </div>
        {board.lanes.map((lane) => {
          const count = Object.values(lane.cells).reduce((n, c) => n + c.count, 0);
          const unfolded = !folded[lane.id];
          // An empty lane has no body, once its last card has switched off.
          const open = unfolded && (count > 0 || ghosts.some((g) => g.laneId === lane.id));
          return (
            <Frame
              as="section"
              key={lane.id}
              className="flex flex-col gap-3 p-3"
              aria-label={lane.title}
            >
              <LaneHeader
                lane={lane}
                count={count}
                open={open}
                onToggle={() => setFolded((f) => ({ ...f, [lane.id]: unfolded }))}
                onOpenIssue={onOpenIssue}
              />
              {open && (
                <div style={grid}>
                  {board.columns.map((c, i) => {
                    const cell = lane.cells[c.id];
                    const edge = i > 0 && <ColumnEdge />;
                    if (c.collapsed) {
                      return (
                        <div key={c.id} className="relative text-center text-[14px] opacity-70">
                          {edge}
                          {cell?.count || ""}
                        </div>
                      );
                    }
                    const more = (cell?.count ?? 0) - (cell?.cards.length ?? 0);
                    return (
                      <div key={c.id} className="relative flex flex-col gap-2">
                        {edge}
                        {ghosts
                          .filter((g) => g.laneId === lane.id && g.columnId === c.id)
                          .map((g) => (
                            <SwitchOff key={`off:${g.key}`} onGone={() => bury(g)}>
                              <CardView
                                card={g.card}
                                youtrackUrl={youtrackUrl}
                                fields={cardFields}
                              />
                            </SwitchOff>
                          ))}
                        {cell?.cards.map((card) => (
                          <SwitchOn key={card.id} animate={diff.entering.has(card.id)}>
                            <Updated
                              change={diff.updated.has(card.id) ? diff : null}
                              settled={ghosts.length === 0}
                            >
                              <CardView
                                card={card}
                                youtrackUrl={youtrackUrl}
                                fields={cardFields}
                                onOpen={onOpenIssue}
                              />
                            </Updated>
                          </SwitchOn>
                        ))}
                        {more > 0 && <span className="text-[14px] opacity-70">+{more} more</span>}
                      </div>
                    );
                  })}
                </div>
              )}
            </Frame>
          );
        })}
      </div>
    </div>
  );
}
