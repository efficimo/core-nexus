import type { ReactElement, ReactNode } from "react";
import { cx } from "../utils/cx";
import {
  RowPrompt,
  type RowState,
  rowClasses,
  VirtualCollection,
  type VirtualCollectionProps,
} from "./collection/VirtualCollection";

export const ROW_CHROMES = ["band", "none"] as const;
export type RowChrome = (typeof ROW_CHROMES)[number];

export type DataListProps<T> = VirtualCollectionProps<T> & {
  /**
   * Content of one row. `state` says whether the row is `selected`, `active`
   * (the keyboard cursor) and `interactive`: with `rowChrome="none"` the
   * item draws these states itself.
   */
  renderItem: (item: T, state: RowState) => ReactNode;
  /**
   * Who draws the state of a row. `"band"` (default): the list, as a band
   * the width of the row, inverted when selected (or active when nothing is
   * selectable) and on hover, behind a ">" gutter on the active row.
   * `"none"`: nothing, the row stays transparent and the item draws its
   * own selection and cursor from `state` (cards, tiles). The roles, the
   * keyboard, the mouse and `onActivate` stay the list's in both cases.
   */
  rowChrome?: RowChrome;
};

/**
 * DataList: the one-column DataGrid, without a header. Same engine and API
 * (VirtualCollection): fixed-height rows on the --px grid, selection,
 * keyboard, busy, empty, end-of-list loading. A listbox when rows can be
 * selected, a list otherwise.
 */
export function DataList<T>({
  renderItem,
  rowChrome = "band",
  ...collection
}: DataListProps<T>): ReactElement {
  const band = rowChrome === "band";
  const mode = collection.selectionMode ?? "none";
  const listbox = mode !== "none";
  const count = collection.items.length;
  return (
    <VirtualCollection
      {...collection}
      role={listbox ? "listbox" : "list"}
      frame={(content, size) => <div style={size}>{content}</div>}
      renderRow={(item, state, dom) => {
        const className = band
          ? cx("flex items-center gap-2 pr-3 text-[16px] leading-tight", rowClasses(state, mode))
          : cx(
              "flex items-stretch text-[16px] leading-tight outline-none select-none",
              state.interactive ? "cursor-pointer" : "cursor-default",
            );
        const content = band ? (
          <>
            <RowPrompt show={state.active} />
            <div className="min-w-0 flex-1">{renderItem(item, state)}</div>
          </>
        ) : (
          <div className="min-w-0 flex-1">{renderItem(item, state)}</div>
        );
        const position = { "aria-setsize": count, "aria-posinset": state.index + 1 };
        return listbox ? (
          <div
            key={dom.id}
            {...dom}
            {...position}
            role="option"
            aria-selected={state.selected}
            className={className}
          >
            {content}
          </div>
        ) : (
          <div key={dom.id} {...dom} {...position} role="listitem" className={className}>
            {content}
          </div>
        );
      }}
    />
  );
}
