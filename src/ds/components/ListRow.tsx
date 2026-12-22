import type { ReactElement, ReactNode } from "react";
import { cx } from "../utils/cx";
import { Slot } from "./primitives/Slot";
import { Rule } from "./Rule";

type Props = {
  label: string;
  sub?: string;
  icon?: ReactNode;
  aside?: ReactNode;
  active?: boolean;
  /**
   * Navigation: the row renders its single child, the application's link
   * (a router <Link to>), with the row's look and content inside: a real
   * href, middle click and cmd-click, no router in the design system.
   */
  asChild?: boolean;
  /** With `asChild`: the link element. */
  children?: ReactElement;
  /** Action: the row is a real button (Enter and Space). Ignored with `asChild`. */
  onClick?: () => void;
  /**
   * Pointer over an interactive row (`onClick`, `asChild`): lets the app
   * cross-highlight (a map, a chart). A plain row takes no handler.
   */
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  className?: string;
};

/**
 * List row, separated from the next by a rule (dots by default; none after
 * the last row). Hover,
 * focus and selection invert the row; selection also carries a `>`
 * prompt, and focus a dashed underline: both show on a current row that has
 * the focus. With `asChild` the row is its child link, with `onClick` a <button>,
 * otherwise a plain row.
 */
export function ListRow({
  label,
  sub,
  icon,
  aside,
  active,
  asChild,
  children,
  onClick,
  onMouseEnter,
  onMouseLeave,
  className,
}: Props): ReactElement {
  const interactive = Boolean(asChild || onClick);
  const classes = cx(
    "group/row relative flex w-full items-center gap-4 px-5 pt-3 pb-4 text-left outline-none",
    // Inverted on hover, focus and when current (aria-current): pinv-interactive.
    interactive ? "cursor-pointer pinv-interactive" : "cursor-default",
    active && "pinv",
    className,
  );
  const content = (
    <>
      {active && (
        <span aria-hidden="true" className="shrink-0">
          &gt;
        </span>
      )}
      {icon && <div className="shrink-0">{icon}</div>}
      <div className="flex-1 min-w-0">
        <div className="text-[18px] leading-tight truncate">{label}</div>
        {sub && <div className="text-[15px] leading-tight opacity-55 mt-1">{sub}</div>}
      </div>
      {aside && <div className="flex items-center gap-2 shrink-0">{aside}</div>}
      <Rule semantic={false} className="absolute inset-x-0 bottom-0 group-last/row:hidden" />
    </>
  );
  const current = active ? ("page" as const) : undefined;
  if (asChild && children) {
    return (
      <Slot
        className={classes}
        aria-current={current}
        content={content}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {children}
      </Slot>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        aria-current={current}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {content}
      </button>
    );
  }
  return (
    <div className={classes} aria-current={current}>
      {content}
    </div>
  );
}
