import type { ReactElement, ReactNode } from "react";
import { cx } from "../utils/cx";

export type LedgerEntry = {
  label: ReactNode;
  value: ReactNode;
  /** React key; default the label when it is a string, else the position. */
  key?: string;
};

type Props = {
  entries: ReadonlyArray<LedgerEntry>;
  className?: string;
};

/**
 * Ledger: the pairs of a detail sheet, as a <dl>. The label on the left, the
 * value aligned right, joined by a line of dots (dot leaders). The dots run
 * under the whole row from its left edge, one --px lit out of two, so they
 * line up from one row to the next; the label and the value cover them on
 * ink bands. Not virtual: for a few dozen lines at most.
 */
export function Ledger({ entries, className }: Props): ReactElement {
  return (
    <dl className={cx("flex flex-col text-[16px] leading-tight", className)}>
      {entries.map((e, i) => (
        <div
          key={e.key ?? (typeof e.label === "string" ? e.label : i)}
          className="relative flex items-end justify-between gap-4 py-1"
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-2 h-1"
            style={{
              background:
                "repeating-linear-gradient(90deg, currentColor 0 var(--px), transparent 0 calc(2 * var(--px)))",
            }}
          />
          <dt className="relative min-w-0 truncate pr-2" style={{ background: "var(--ink)" }}>
            {e.label}
          </dt>
          <dd className="relative shrink-0 pl-2 text-right" style={{ background: "var(--ink)" }}>
            {e.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
