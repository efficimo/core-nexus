import type { CSSProperties, ReactElement, ReactNode } from "react";
import { cx } from "../utils/cx";
import {
  RowPrompt,
  rowClasses,
  VirtualCollection,
  type VirtualCollectionProps,
} from "./collection/VirtualCollection";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { Frame } from "./primitives/Frame";
import { Rule } from "./Rule";

export const DATA_GRID_VARIANTS = ["terminal", "framed"] as const;
export type DataGridVariant = (typeof DATA_GRID_VARIANTS)[number];

export const COLUMN_ALIGNS = ["start", "center", "end"] as const;
export type ColumnAlign = (typeof COLUMN_ALIGNS)[number];

export type SortDirection = "asc" | "desc";
export type DataGridSort = { key: string; direction: SortDirection };

export type DataGridColumn<T> = {
  key: string;
  header: ReactNode;
  /** A number: --px. A string: a CSS grid track ("1fr", "minmax(…)"). Default "1fr". */
  width?: number | string;
  align?: ColumnAlign;
  /** Cell content. Default: the item's `key` field, as text. */
  render?: (item: T, index: number) => ReactNode;
  /** Default: sortable as soon as the grid has `onSortChange`. */
  sortable?: boolean;
};

export type DataGridProps<T> = VirtualCollectionProps<T> & {
  columns: ReadonlyArray<DataGridColumn<T>>;
  /** The current sort. The grid only shows it: the application sorts `items`. */
  sort?: DataGridSort;
  onSortChange?: (sort: DataGridSort) => void;
  /** Under the rows, after a rule. */
  footer?: ReactNode;
  /**
   * "terminal" (default): header underlined by a solid 2 --px rule, no
   * column border, footer after a dashed rule. "framed": a Frame around,
   * header on the hatch, dotted column separators.
   */
  variant?: DataGridVariant;
  /** Every other row on the page dither. Meant for "framed". */
  zebra?: boolean;
};

const ALIGN: Record<ColumnAlign, string> = {
  start: "justify-start text-left",
  center: "justify-center text-center",
  end: "justify-end text-right",
};

const track = (w: number | string | undefined) =>
  w === undefined ? "minmax(0, 1fr)" : typeof w === "number" ? `calc(${w} * var(--px))` : w;

/**
 * DataGrid: a virtual table on the --px grid (role grid). Fixed-height rows,
 * a sticky header with the sort (▲ ▼, aria-sort), selection and keyboard
 * from the shared engine (VirtualCollection), a footer. The data is never
 * sorted here: `onSortChange` hands the new sort to the application.
 */
export function DataGrid<T>({
  columns,
  sort,
  onSortChange,
  footer,
  variant = "terminal",
  zebra,
  ...collection
}: DataGridProps<T>): ReactElement {
  const rowHeight = collection.rowHeight ?? 10;
  const framed = variant === "framed";
  const line = framed ? 1 : 2;
  const template = `calc(5 * var(--px)) ${columns.map((c) => track(c.width)).join(" ")}`;
  const grid: CSSProperties = { display: "grid", gridTemplateColumns: template };
  const mode = collection.selectionMode ?? "none";
  const sep = (i: number) => framed && i > 0 && "pcolsep";

  const header = (
    <div className="sticky top-0 z-10" style={{ background: "var(--ink)" }}>
      <div
        role="row"
        aria-rowindex={1}
        className="items-stretch plabel-sm"
        style={{
          ...grid,
          height: `calc(${rowHeight} * var(--px))`,
          ...(framed ? { background: "var(--hatch)" } : {}),
        }}
      >
        <span aria-hidden="true" />
        {columns.map((col, i) => {
          const sortable = col.sortable ?? Boolean(onSortChange);
          const dir = sort?.key === col.key ? sort.direction : undefined;
          const ariaSort = !sortable
            ? undefined
            : dir === "asc"
              ? "ascending"
              : dir === "desc"
                ? "descending"
                : "none";
          const label = (
            <span className={cx("inline-flex items-center gap-2", framed && "pband")}>
              {col.header}
              {dir && <PixelIcon def={ICONS[dir === "asc" ? "up" : "down"]} scale={1} />}
            </span>
          );
          return (
            <div
              key={col.key}
              role="columnheader"
              aria-colindex={i + 1}
              aria-sort={ariaSort}
              className={cx("flex min-w-0 items-center px-3", ALIGN[col.align ?? "start"], sep(i))}
            >
              {sortable ? (
                <button
                  type="button"
                  className={cx(
                    "flex h-full w-full items-center outline-none pinv-interactive cursor-pointer",
                    ALIGN[col.align ?? "start"],
                  )}
                  onClick={() =>
                    onSortChange?.({
                      key: col.key,
                      direction: dir === "asc" ? "desc" : "asc",
                    })
                  }
                >
                  {label}
                </button>
              ) : (
                label
              )}
            </div>
          );
        })}
      </div>
      <Rule variant="solid" thickness={line} semantic={false} />
    </div>
  );

  return (
    <VirtualCollection
      {...collection}
      role="grid"
      aria={{
        "aria-rowcount": collection.items.length + 1,
        "aria-colcount": columns.length,
      }}
      header={header}
      headerHeight={rowHeight + line}
      footer={
        footer !== undefined && (
          <div className="shrink-0">
            <Rule variant={framed ? "dots" : "dash"} semantic={false} />
            <div className="px-3 py-2">{footer}</div>
          </div>
        )
      }
      frame={(content, size) =>
        framed ? (
          <Frame className="relative" style={size}>
            {/* Inside the stroke, cut by the frame's own silhouette. */}
            <div className="absolute inset-1" style={{ clipPath: "var(--clip-out)" }}>
              {content}
            </div>
          </Frame>
        ) : (
          <div style={size}>{content}</div>
        )
      }
      renderRow={(item, state, dom) => (
        <div
          key={dom.id}
          {...dom}
          role="row"
          aria-rowindex={state.index + 2}
          aria-selected={mode === "none" ? undefined : state.selected}
          className={cx(
            "items-stretch text-[16px] leading-tight",
            rowClasses(state, mode),
            zebra && state.index % 2 === 1 && !state.selected && "pzebra",
          )}
          style={{ ...dom.style, ...grid }}
        >
          <RowPrompt show={state.active} />
          {columns.map((col, i) => (
            <div
              key={col.key}
              role="gridcell"
              aria-colindex={i + 1}
              className={cx("flex min-w-0 items-center px-3", ALIGN[col.align ?? "start"], sep(i))}
            >
              <span className="truncate">
                {col.render
                  ? col.render(item, state.index)
                  : String((item as Record<string, unknown>)[col.key] ?? "")}
              </span>
            </div>
          ))}
        </div>
      )}
    />
  );
}
