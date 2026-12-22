import { cx, Rule } from "@core-nexus/ds";
import {
  type Absence,
  type Away,
  addMonths,
  awayByDay,
  type Day,
  isWeekend,
  type Month,
  monthOf,
  monthsBetween,
  monthWeeks,
} from "@core-nexus/integrations/payfit";
import {
  type Coverage,
  type MonthStatus,
  monthStatus,
} from "@core-nexus/integrations/payfit/coverage";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  memo,
  type ReactElement,
  type Ref,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

// Built once: a formatter costs far more than what it formats, and a month asks for thirty.
const MONTH_FORMAT = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const monthTitle = (month: Month) => MONTH_FORMAT.format(new Date(`${month}-01T00:00:00`));
const dayTitle = (day: Day) => DAY_FORMAT.format(new Date(`${day}T00:00:00`));

/** A month whose absences are not there says so: empty, it would read "no one is away". */
const STATUS_TEXT = { loading: "Loading", failed: "Not loaded" } as const;

const HALF_LABEL = { am: "morning", pm: "afternoon" } as const;

/** What the page can ask of the calendar: bring a month to the top. */
export type MonthCalendarHandle = { scrollTo: (month: Month) => void };

/**
 * The months reachable on either side of today's: a century each way, as
 * good as endless. Only those in view (and OVERSCAN around) are rendered.
 */
const REACH = 1200;
const OVERSCAN = 2;
/** Estimated heights, in px, before a month is measured: title, weekdays, a week. */
const TITLE_PX = 44;
const HEAD_PX = 28;
const WEEK_PX = 89;

type Props = {
  absences: readonly Absence[];
  /** The months whose absences are known; undefined: all of them. */
  coverage?: Coverage;
  /** The people shown; null: everyone. */
  shown: ReadonlySet<string> | null;
  /** Today, framed; its month comes first in view. */
  today: Day;
  /** The months drawn changed (those in view, and a little around): the page fetches theirs. */
  onMonthsChange?: (first: Month, last: Month) => void;
  ref?: Ref<MonthCalendarHandle>;
};

/** One person away: full day, a solid band; half a day, an outlined one, its half said. */
function AwayChip({ away }: { away: Away }): ReactElement {
  const label = away.half ? `${away.person}, ${HALF_LABEL[away.half]}` : away.person;
  return (
    <li
      title={label}
      className={cx(
        "truncate px-1 text-[13px] leading-[18px]",
        away.half ? "outline outline-1 -outline-offset-1 outline-paper" : "bg-paper text-ink",
      )}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true">
        {away.half && <span className="plabel-xs mr-1">{away.half === "am" ? "AM" : "PM"}</span>}
        {away.person}
      </span>
    </li>
  );
}

function DayCell({
  day,
  away,
  today,
  known,
}: {
  day: Day;
  away: Away[];
  today: boolean;
  known: boolean;
}): ReactElement {
  const weekend = isWeekend(day);
  return (
    <td
      aria-current={today ? "date" : undefined}
      className={cx(
        "h-[88px] min-w-0 p-1 align-top",
        // Nothing known of this day: a dither, never the blank of a day with everyone there.
        !known && "[background:var(--dither-25)]",
        today && "outline outline-2 -outline-offset-2 outline-paper",
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <span
          className={cx(
            "plabel-xs self-end px-1",
            today && "bg-paper text-ink",
            weekend && !today && known && "opacity-50",
            !known && !today && "bg-ink",
          )}
        >
          <span aria-hidden="true">{Number(day.slice(8))}</span>
          <span className="sr-only">{dayTitle(day)}</span>
        </span>
        {away.length > 0 && (
          <ul className="flex min-w-0 flex-col gap-1">
            {away.map((a) => (
              <AwayChip key={a.person} away={a} />
            ))}
          </ul>
        )}
      </div>
    </td>
  );
}

/** A month's name, then a dotted line to the edge (as SectionTitle). */
function MonthTitle({
  month,
  status,
  pinned,
}: {
  month: Month;
  status: MonthStatus;
  pinned?: boolean;
}): ReactElement {
  const content = (
    <>
      {monthTitle(month)}
      {/* The heading is the structure: the line is decoration only. */}
      <Rule semantic={false} className="w-auto flex-1" />
      {status !== "loaded" && <span>{STATUS_TEXT[status]}</span>}
    </>
  );
  const className = "plabel-sm flex items-center gap-3 bg-ink px-2 py-2 leading-none";
  // The pinned copy repeats a heading already in the month: not one itself, hidden from readers.
  return pinned ? (
    <div aria-hidden="true" className={className}>
      {content}
    </div>
  ) : (
    <h3 className={className}>{content}</h3>
  );
}

/** Memoised: scrolling renders the calendar at each step, not the months already drawn. */
const MonthBlock = memo(function MonthBlock({
  month,
  byDay,
  today,
  status,
}: {
  month: Month;
  byDay: Map<Day, Away[]>;
  today: Day;
  status: MonthStatus;
}): ReactElement {
  const weeks = monthWeeks(month);
  return (
    <section
      aria-label={monthTitle(month)}
      aria-busy={status === "loading" || undefined}
      className="flex flex-col"
    >
      <MonthTitle month={month} status={status} />
      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">
          Absences, {monthTitle(month)}
          {status !== "loaded" && `, ${STATUS_TEXT[status].toLowerCase()}`}
        </caption>
        <thead>
          <tr className="border-paper border-b">
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" className="plabel-xs px-2 py-1 text-left opacity-70">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.find(Boolean) ?? month} className="border-paper border-b">
              {week.map((day, i) =>
                day ? (
                  <DayCell
                    key={day}
                    day={day}
                    away={byDay.get(day) ?? []}
                    today={day === today}
                    known={status === "loaded"}
                  />
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the empty cells of a fixed week.
                  <td key={i} />
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
});

/**
 * The absences, month after month, in one endless scrolling column: a week
 * per row, Monday first, each day the people away that day (a solid band for
 * a day, an outlined one for half a day). Virtualised by month (TanStack
 * Virtual): only the months in view are in the DOM, each measured once
 * drawn (4 to 6 weeks, a busy day taller). Opens on today's month.
 */
export function MonthCalendar({
  absences,
  coverage,
  shown,
  today,
  onMonthsChange,
  ref,
}: Props): ReactElement {
  const byDay = useMemo(() => awayByDay(absences, shown), [absences, shown]);
  const scroller = useRef<HTMLElement>(null);
  const origin = monthOf(today);
  const monthAt = (index: number) => addMonths(origin, index - REACH);

  const statusOf = (month: Month): MonthStatus =>
    coverage ? monthStatus(month, coverage) : "loaded";

  const virtualizer = useVirtualizer({
    count: REACH * 2 + 1,
    getScrollElement: () => scroller.current,
    estimateSize: (i) => TITLE_PX + HEAD_PX + monthWeeks(monthAt(i)).length * WEEK_PX,
    overscan: OVERSCAN,
    initialOffset: () =>
      // Today's month on top from the first frame: the months above, estimated.
      Array.from({ length: REACH }, (_, i) => i).reduce(
        (sum, i) => sum + TITLE_PX + HEAD_PX + monthWeeks(monthAt(i)).length * WEEK_PX,
        0,
      ),
  });

  const drawn = virtualizer.getVirtualItems();
  const first = drawn[0] ? monthAt(drawn[0].index) : origin;
  const last = drawn.at(-1) ? monthAt(drawn.at(-1)?.index ?? REACH) : origin;
  const report = useRef(onMonthsChange);
  report.current = onMonthsChange;
  useEffect(() => {
    report.current?.(first, last);
  }, [first, last]);

  const offset = virtualizer.scrollOffset ?? 0;
  const reading = virtualizer.getVirtualItems().find((v) => v.end > offset);
  const current = reading && reading.start < offset ? monthAt(reading.index) : null;

  const scrollTo = (month: Month) => {
    const index = REACH + monthsBetween(origin, month);
    if (index >= 0 && index <= REACH * 2) virtualizer.scrollToIndex(index, { align: "start" });
  };
  useImperativeHandle(ref, () => ({ scrollTo }));

  // biome-ignore lint/correctness/useExhaustiveDependencies: opens on today's month, once; the estimate above lands near it, this settles it.
  useLayoutEffect(() => {
    scrollTo(origin);
  }, []);

  return (
    <section
      ref={scroller}
      className="relative h-[calc(100vh-260px)] min-h-[320px] overflow-y-auto [overflow-anchor:none]"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region takes the focus, so it scrolls by keyboard too.
      tabIndex={0}
      aria-label="Absences by month"
    >
      {/* The month being read, pinned on top. A sticky title inside each
          month cannot work here: the months are moved by a transform. This
          one follows the scroll offset; the month's own title, under it,
          shows when the month starts. Zero height: it takes no room. */}
      {current && (
        <div className="sticky top-0 z-10 h-0">
          <MonthTitle month={current} status={statusOf(current)} pinned />
        </div>
      )}
      <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((v) => {
          const month = monthAt(v.index);
          return (
            <div
              key={month}
              data-index={v.index}
              ref={virtualizer.measureElement}
              className="absolute top-0 left-0 w-full"
              style={{ transform: `translateY(${v.start}px)` }}
            >
              <MonthBlock month={month} byDay={byDay} today={today} status={statusOf(month)} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
