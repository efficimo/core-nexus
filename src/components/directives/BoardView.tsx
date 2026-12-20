import {
  Crt,
  cx,
  Frame,
  flash,
  ICONS,
  Inverted,
  PixelIcon,
  ProgressBar,
  Tag,
  WAVE_TICKS,
} from "@core-nexus/ds";
import {
  type Board,
  type BoardDiff,
  type BoardLane,
  type Card,
  cardSignature,
  diffBoards,
  type LeavingCard,
  laneProgress,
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
  const [on, setOn] = useState(!animate);
  useEffect(() => {
    if (on) return;
    const raf = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(raf);
  }, [on]);
  if (!animated) return <>{children}</>;
  return <Crt open={on}>{children}</Crt>;
}

/**
 * A card still in its place whose content changed: the wave of stars
 * crosses it, once per change (`change` is a new value each time).
 */
function Updated({ change, children }: { change: unknown; children: ReactNode }): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!change) return;
    return flash(box.current?.firstElementChild ?? null, WAVE_TICKS, { style: "stars" });
  }, [change]);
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
function useBoardChanges(board: Board): {
  diff: BoardDiff;
  ghosts: LeavingCard[];
  bury: (ghost: LeavingCard) => void;
} {
  // The diff is known in the render that brings the new board: a card that
  // must switch on mounts unlit. Kept per board, so a second render (strict
  // mode) does not diff the board against itself.
  const memo = useRef<{ board: Board; diff: BoardDiff } | null>(null);
  if (memo.current?.board !== board) {
    memo.current = { board, diff: diffBoards(memo.current?.board ?? null, board) };
  }
  const diff = memo.current.diff;
  const [ghosts, setGhosts] = useState<LeavingCard[]>([]);
  // Before paint: the cards that left are back at once, to switch off there.
  useLayoutEffect(() => {
    if (diff.leaving.length) setGhosts((g) => [...g, ...diff.leaving]);
  }, [diff]);
  const bury = (ghost: LeavingCard) => setGhosts((g) => g.filter((x) => x !== ghost));
  return { diff, ghosts, bury };
}

/**
 * A swimlane's title: a paper band (ink and paper swapped) the width of
 * the board. The fold toggle and the title; the story's id opens its
 * dialog, as a card does; on the right, how far it is: its resolved cards
 * out of all, and the bar.
 */
function LaneHeader({
  board,
  lane,
  open,
  onToggle,
  onOpenIssue,
}: {
  board: Board;
  lane: BoardLane;
  open: boolean;
  onToggle: () => void;
  onOpenIssue?: (card: Card) => void;
}): ReactElement {
  const { resolved, total } = laneProgress(board, lane);
  const story = lane.issueId;
  return (
    <Inverted className="flex items-center gap-3 px-3 py-2 text-[16px]">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? "Fold" : "Unfold"} ${lane.title}`}
        onClick={onToggle}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
      >
        <PixelIcon def={ICONS[open ? "minus" : "plus"]} scale={2} className="shrink-0" />
        <span className="truncate font-bold">{lane.title}</span>
      </button>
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
      {total > 0 && (
        <span className="flex shrink-0 items-center gap-2">
          <span className="text-[14px]">
            {resolved}/{total} resolved
          </span>
          <ProgressBar
            value={resolved / total}
            steps={10}
            label={`${lane.title}: ${resolved} of ${total} resolved`}
            className="w-[calc(24*var(--px))]"
          />
        </span>
      )}
    </Inverted>
  );
}

/**
 * A YouTrack board as the agile shows it: its columns (collapsed ones kept
 * narrow), a row per swimlane (a story, or the cards without one), the cards
 * in their cells. Read only; each card links to its issue.
 */
export function BoardView({ board, youtrackUrl, cardFields, onOpenIssue }: Props): ReactElement {
  const { diff, ghosts, bury } = useBoardChanges(board);
  const [folded, setFolded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(board.lanes.map((l) => [l.id, l.collapsed])),
  );
  const grid: CSSProperties = {
    display: "grid",
    gridTemplateColumns: board.columns.map((c) => (c.collapsed ? COLLAPSED : COLUMN)).join(" "),
    gap: "12px",
  };
  const columnCount = (id: string) =>
    board.lanes.reduce((n, l) => n + (l.cells[id]?.count ?? 0), 0);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max flex-col gap-4">
        <div style={grid} className="sticky top-0 z-10">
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
          const open = !folded[lane.id];
          return (
            <section key={lane.id} className="flex flex-col gap-2" aria-label={lane.title}>
              <LaneHeader
                board={board}
                lane={lane}
                open={open}
                onToggle={() => setFolded((f) => ({ ...f, [lane.id]: open }))}
                onOpenIssue={onOpenIssue}
              />
              {open && (
                <div style={grid}>
                  {board.columns.map((c) => {
                    const cell = lane.cells[c.id];
                    if (c.collapsed) {
                      return (
                        <div key={c.id} className="text-center text-[14px] opacity-70">
                          {cell?.count || ""}
                        </div>
                      );
                    }
                    const more = (cell?.count ?? 0) - (cell?.cards.length ?? 0);
                    return (
                      <div key={c.id} className="flex flex-col gap-2">
                        {ghosts
                          .filter((g) => g.laneId === lane.id && g.columnId === c.id)
                          .map((g) => (
                            <SwitchOff
                              key={`off:${g.card.id}:${cardSignature(g.card)}`}
                              onGone={() => bury(g)}
                            >
                              <CardView
                                card={g.card}
                                youtrackUrl={youtrackUrl}
                                fields={cardFields}
                              />
                            </SwitchOff>
                          ))}
                        {cell?.cards.map((card) => (
                          <SwitchOn key={card.id} animate={diff.entering.has(card.id)}>
                            <Updated change={diff.updated.has(card.id) ? diff : null}>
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
            </section>
          );
        })}
      </div>
    </div>
  );
}
