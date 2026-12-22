import { useVirtualizer } from "@tanstack/react-virtual";
import {
  type ComponentType,
  type CSSProperties,
  type FocusEvent,
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type Glint,
  playGlintProp,
  playWave,
  useOffscreenPause,
  type Wave,
} from "../../styles/motion";
import { pxUnit } from "../../styles/tokens";
import { cx } from "../../utils/cx";
import { EmptyState } from "../EmptyState";
import { Loader, type LoaderProps } from "../Loader";
import { type CollectionKey, cursorIndex, indexOfMark, listMark, type RowMark } from "./cursor";

/**
 * Engine shared by DataGrid and DataList: virtual rows on the --px grid,
 * selection, keyboard, busy and empty states, end-of-list loading. Internal
 * to the design system: the two components only add their header and the
 * content of a row.
 */

export type { CollectionKey };

export const SELECTION_MODES = ["none", "single", "multi"] as const;
export type SelectionMode = (typeof SELECTION_MODES)[number];

/** The API common to DataGrid and DataList. Lengths in --px. */
export type VirtualCollectionProps<T> = {
  items: readonly T[];
  /** A stable key per item: selection and row identity. */
  itemKey: (item: T, index: number) => CollectionKey;
  /** Accessible name of the collection. */
  label: string;
  /** Fixed row height, in --px (default 10): rows stay on the pixel grid. */
  rowHeight?: number;
  /** Height of the whole component, in --px. Default: ten rows. */
  height?: number;
  /** Takes the height of its container instead (a flex column, a fixed box). */
  fill?: boolean;
  /** Rows rendered beyond the visible ones, each way (default 8). */
  overscan?: number;
  /**
   * "none" (default): rows can still be activated. "single": the selection
   * follows the keyboard cursor. "multi": Space and Ctrl/Cmd-click toggle,
   * Shift extends, Ctrl/Cmd+A selects everything.
   */
  selectionMode?: SelectionMode;
  /** Selected keys (controlled). Unset: the component keeps its own. */
  selected?: readonly CollectionKey[];
  onSelect?: (keys: CollectionKey[]) => void;
  /** Enter or double-click on a row. */
  onActivate?: (item: T, index: number) => void;
  /**
   * Action wave on the row when it is activated (Enter, double-click),
   * never on selection or keyboard moves: `true` the wave at its default
   * length, a number its length in ticks. Default `false`, as in Log.
   * Scrolling the collection stops it at once, so it never stays over a
   * row that has moved or been reused.
   */
  wave?: Wave;
  /**
   * Glint on the activated row: a star on one of its corners (`true` the
   * top-right one), overflowing the row. Same triggers and same stop as
   * `wave`, combinable with it. Default `false`.
   */
  glint?: Glint;
  /**
   * Loading. One prop, two states, told apart by the data already there:
   * - first load (`busy`, no item yet): the body under the header shows the
   *   Loader centred on the page dither, where the empty state would be;
   *   the empty state never shows while busy;
   * - reload (`busy` with items): the rows stay, a scrolling hatch runs
   *   after the last one.
   */
  busy?: boolean;
  /** The loader of the first load, here only; default: the provider's (<Loader />). */
  loader?: ComponentType<LoaderProps>;
  /** Accessible label of the first load; default "Loading". */
  loadingLabel?: string;
  /**
   * No item and nothing loading: the body under the header becomes the page
   * dither, with an icon and a label centred (EmptyState, bare: no frame of
   * its own). A string is that label (default "Nothing to show"); any other
   * node is drawn centred on the dither instead.
   */
  empty?: ReactNode;
  /**
   * The last row was rendered: load the next page. Once per list: again when
   * its length, its first or its last key changes.
   */
  onEndReached?: () => void;
  className?: string;
};

/** What a component hands to a row it renders. */
export type RowState = {
  index: number;
  selected: boolean;
  /** Keyboard cursor, while the collection has the focus. */
  active: boolean;
  /** The row reacts to the pointer (selection or activation). */
  interactive: boolean;
};

type ShellProps<T> = VirtualCollectionProps<T> & {
  /** Role of the scrolling element: grid, listbox or list. */
  role: "grid" | "listbox" | "list";
  /** ARIA of the scrolling element beyond the role (aria-rowcount…). */
  aria?: Record<string, string | number | boolean | undefined>;
  /** Sticky header inside the scroller (DataGrid), and its height in --px. */
  header?: ReactNode;
  headerHeight?: number;
  /** One row: the element with its role, `id`, `style` and handlers applied. */
  renderRow: (item: T, state: RowState, props: RowDomProps) => ReactElement;
  /** Under the scroller (DataGrid footer). */
  footer?: ReactNode;
  /** Wraps the scroller and the footer: a plain box or a Frame. */
  frame: (content: ReactNode, size: CSSProperties) => ReactElement;
};

export type RowDomProps = {
  id: string;
  style: CSSProperties;
  onClick: (e: MouseEvent) => void;
  onDoubleClick: (e: MouseEvent<HTMLElement>) => void;
};

const PROMPT = ">";

/** The ">" gutter of a row: always reserved, so the content never shifts. */
export function RowPrompt({ show }: { show: boolean }): ReactElement {
  return (
    <span aria-hidden="true" className="w-5 shrink-0 text-center">
      {show ? PROMPT : ""}
    </span>
  );
}

/** Classes of a row according to its state (inversion, hover). */
export function rowClasses(state: RowState, mode: SelectionMode): string {
  const inverted = state.selected || (state.active && mode === "none");
  return cx(
    "outline-none select-none",
    state.interactive ? "cursor-pointer pinv-interactive" : "cursor-default",
    inverted && "pinv",
  );
}

/** Smallest height of the empty state, in rows (with `fill`, or a short collection). */
const EMPTY_MIN_ROWS = 3;

export function VirtualCollection<T>(props: ShellProps<T>): ReactElement {
  const {
    items,
    itemKey,
    label,
    rowHeight = 10,
    height,
    fill,
    overscan = 8,
    selectionMode = "none",
    selected,
    onSelect,
    onActivate,
    wave = false,
    glint = false,
    busy,
    loader,
    loadingLabel,
    empty,
    onEndReached,
    className,
    role,
    aria,
    header,
    headerHeight = 0,
    renderRow,
    footer,
    frame,
  } = props;

  const scrollRef = useRef<HTMLDivElement>(null);
  const idBase = useId();
  // One --px in CSS pixels, read once mounted (tokens are not read while rendering).
  const [unit, setUnit] = useState(4);
  useLayoutEffect(() => setUnit(pxUnit()), []);
  const rowPx = rowHeight * unit;
  const headerPx = headerHeight * unit;

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowPx,
    overscan,
    scrollMargin: headerPx,
    getItemKey: (i) => itemKey(items[i] as T, i),
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when the row size changes.
  useLayoutEffect(() => virtualizer.measure(), [rowPx, headerPx]);

  // Selection: controlled through `selected`, otherwise kept here.
  const [own, setOwn] = useState<CollectionKey[]>([]);
  const current = selected ?? own;
  const selectedSet = useMemo(() => new Set(current), [current]);
  const commit = useCallback(
    (keys: CollectionKey[]) => {
      if (selected === undefined) setOwn(keys);
      onSelect?.(keys);
    },
    [selected, onSelect],
  );

  // The keyboard cursor and the anchor of a range, by key: they follow their
  // row when the list is sorted or refreshed under them.
  const [cursor, setCursor] = useState<RowMark | null>(null);
  const [focused, setFocused] = useState(false);
  const anchor = useRef<RowMark | null>(null);
  const keyAt = (i: number) => itemKey(items[i] as T, i);
  const markAt = (index: number): RowMark => ({ key: keyAt(index), index });
  const setActive = (index: number) => setCursor(markAt(index));
  // biome-ignore lint/correctness/useExhaustiveDependencies: `itemKey` is often an inline function; a key is stable per item.
  const active = useMemo(() => cursorIndex(cursor, items, itemKey), [cursor, items]);
  // The mark is kept up to date: gone later, the row leaves its last place.
  const activeKey = active < 0 ? undefined : keyAt(active);
  useEffect(() => {
    if (activeKey === undefined) return;
    setCursor((c) =>
      c?.key === activeKey && c.index === active ? c : { key: activeKey, index: active },
    );
  }, [activeKey, active]);

  const select = (index: number, how: { toggle?: boolean; range?: boolean } = {}) => {
    if (selectionMode === "none" || index < 0) return;
    const key = keyAt(index);
    if (selectionMode === "single") {
      commit([key]);
      return;
    }
    const from = indexOfMark(anchor.current, items, itemKey);
    if (how.range && from >= 0) {
      const [a, b] = [Math.min(from, index), Math.max(from, index)];
      const keys: CollectionKey[] = [];
      for (let i = a; i <= b; i++) keys.push(keyAt(i));
      commit(keys);
      return;
    }
    anchor.current = markAt(index);
    if (how.toggle) {
      commit(selectedSet.has(key) ? current.filter((k) => k !== key) : [...current, key]);
    } else commit([key]);
  };

  const move = (to: number, extend: boolean) => {
    if (!items.length) return;
    const index = Math.max(0, Math.min(items.length - 1, to));
    setActive(index);
    virtualizer.scrollToIndex(index, { align: "auto" });
    if (selectionMode === "single") select(index);
    else if (selectionMode === "multi" && extend) {
      if (indexOfMark(anchor.current, items, itemKey) < 0) {
        anchor.current = markAt(active < 0 ? index : active);
      }
      select(index, { range: true });
    }
  };

  // The running wave, if any: stopped by the next one, a scroll, an unmount.
  const stopWave = useRef<() => void>(() => {});
  useEffect(() => () => stopWave.current(), []);
  const activate = (index: number, row: Element | null) => {
    if (!onActivate) return;
    stopWave.current();
    const stops = [playWave(row, wave), playGlintProp(row, glint)];
    stopWave.current = () => {
      for (const stop of stops) stop();
    };
    onActivate(items[index] as T, index);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Keys typed in a header control (a sort button) stay there.
    if (e.target !== e.currentTarget) return;
    const page = Math.max(
      1,
      Math.floor(((scrollRef.current?.clientHeight ?? rowPx) - headerPx) / rowPx) - 1,
    );
    const from = active < 0 ? -1 : active;
    const handled = (() => {
      switch (e.key) {
        case "ArrowDown":
          move(from + 1, e.shiftKey);
          return true;
        case "ArrowUp":
          move(from < 0 ? 0 : from - 1, e.shiftKey);
          return true;
        case "Home":
          move(0, e.shiftKey);
          return true;
        case "End":
          move(items.length - 1, e.shiftKey);
          return true;
        case "PageDown":
          move(Math.max(0, from) + page, e.shiftKey);
          return true;
        case "PageUp":
          move(Math.max(0, from) - page, e.shiftKey);
          return true;
        case "Enter":
          if (from >= 0) activate(from, document.getElementById(rowId(from)));
          return from >= 0;
        case " ":
          if (from >= 0) select(from, { toggle: selectionMode === "multi" });
          return from >= 0 && selectionMode !== "none";
        case "a":
          if (selectionMode === "multi" && (e.ctrlKey || e.metaKey)) {
            commit(items.map((it, i) => itemKey(it, i)));
            return true;
          }
          return false;
        default:
          return false;
      }
    })();
    if (handled) e.preventDefault();
  };

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    setFocused(true);
    if (active < 0 && items.length) {
      // Back on the first selected row, or the first one.
      const first = items.findIndex((it, i) => selectedSet.has(itemKey(it, i)));
      setActive(first < 0 ? 0 : first);
    }
  };

  const virtualItems = virtualizer.getVirtualItems();
  const last = virtualItems[virtualItems.length - 1];
  const reported = useRef("");
  const list = listMark(items, itemKey);
  useEffect(() => {
    if (!onEndReached || !last || last.index < items.length - 1) return;
    if (reported.current === list) return;
    reported.current = list;
    onEndReached();
  }, [last, items.length, list, onEndReached]);

  const rowId = (i: number) => `${idBase}-row-${i}`;
  const activeRendered = virtualItems.some((v) => v.index === active);
  const interactive = selectionMode !== "none" || Boolean(onActivate);
  const isEmpty = items.length === 0;
  const pauseHatch = useOffscreenPause<HTMLDivElement>(!!busy && !isEmpty);

  const defaultHeight = rowHeight * 10 + headerHeight;
  const size: CSSProperties = fill
    ? { height: "100%", minHeight: 0 }
    : { height: `calc(${height ?? defaultHeight} * var(--px))` };

  // The role comes from the caller (grid, listbox or list), so the linter
  // cannot check its ARIA statically: it is gathered here, each attribute
  // valid for its role: a list has neither aria-multiselectable nor
  // aria-activedescendant, which belong to the widgets, grid and listbox.
  const a11y = {
    role,
    "aria-label": label,
    "aria-activedescendant":
      role !== "list" && focused && activeRendered ? rowId(active) : undefined,
    "aria-multiselectable": role !== "list" && selectionMode === "multi" ? true : undefined,
    "aria-busy": busy || undefined,
    // Focusable: the keyboard cursor lives here.
    tabIndex: 0,
    ...aria,
  };
  const scroller = (
    // biome-ignore lint/a11y/noStaticElementInteractions: the role (grid, listbox or list) is in `a11y`; the element is focusable and handles the keyboard.
    <div
      ref={scrollRef}
      {...a11y}
      onKeyDown={onKeyDown}
      onScroll={() => {
        stopWave.current();
        stopWave.current = () => {};
      }}
      onFocus={onFocus}
      onBlur={(e) => {
        if (e.target === e.currentTarget) setFocused(false);
      }}
      className="pscroll relative min-h-0 flex-1 outline-none"
    >
      {header}
      {isEmpty ? (
        // Empty or first load: no frame of its own (the collection is the
        // frame). The whole body under the header is a window onto the page
        // dither, the icon and label (or the loader) centred; at least a few
        // rows high, never cut.
        <div
          className="flex flex-col items-center justify-center"
          style={{
            height: `calc(100% - ${headerPx}px)`,
            minHeight: rowPx * EMPTY_MIN_ROWS,
            background: "var(--dither-page) fixed",
          }}
        >
          {busy ? (
            <Loader loader={loader} label={loadingLabel} showLabel />
          ) : typeof empty === "string" || empty === undefined ? (
            <EmptyState bare label={empty ?? "Nothing to show"} />
          ) : (
            empty
          )}
        </div>
      ) : (
        <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualItems.map((v) => {
            const item = items[v.index] as T;
            const state: RowState = {
              index: v.index,
              selected: selectedSet.has(v.key as CollectionKey),
              active: focused && v.index === active,
              interactive,
            };
            return (
              <Fragment key={v.key}>
                {renderRow(item, state, {
                  id: rowId(v.index),
                  style: {
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: rowPx,
                    transform: `translateY(${v.start - headerPx}px)`,
                  },
                  onClick: (e) => {
                    setActive(v.index);
                    select(v.index, {
                      toggle: e.ctrlKey || e.metaKey,
                      range: e.shiftKey,
                    });
                  },
                  onDoubleClick: (e) => activate(v.index, e.currentTarget),
                })}
              </Fragment>
            );
          })}
        </div>
      )}
      {busy && !isEmpty && (
        <div
          ref={pauseHatch}
          aria-hidden="true"
          className="hatch-run"
          style={{
            height: rowPx,
            minHeight: rowPx,
          }}
        />
      )}
    </div>
  );

  // A solid ground: the page dither stops at the edge of the collection.
  return frame(
    <div
      className={cx("flex h-full min-h-0 flex-col", className)}
      style={{ background: "var(--ink)" }}
    >
      {scroller}
      {footer}
    </div>,
    size,
  );
}
