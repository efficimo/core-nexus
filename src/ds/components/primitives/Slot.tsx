import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { cx } from "../../utils/cx";

type SlotProps = {
  /** The one element to render instead of the component's own (a router <Link>…). */
  children: ReactNode;
  /** Content put inside that element, in place of its own children. */
  content: ReactNode;
  className?: string;
  [prop: string]: unknown;
};

/**
 * `asChild` support, Radix style: renders the single child element with the
 * component's props merged in (classes joined; a handler set on both sides
 * runs the child's, then the component's; the child's other props kept unless
 * the component sets them) and the component's content inside. Lets a
 * design-system component take the application's router link without
 * importing the router.
 */
export function Slot({ children, content, className, ...props }: SlotProps): ReactElement | null {
  const child = Children.only(children);
  if (!isValidElement<Record<string, unknown> & { className?: string }>(child)) return null;
  // Unset props are left out: an undefined handler would wipe the child's own.
  const set = Object.fromEntries(
    Object.entries(props)
      .filter(([, v]) => v !== undefined)
      .map(([name, v]) => [name, /^on[A-Z]/.test(name) ? both(child.props[name], v) : v]),
  );
  return cloneElement(
    child,
    { ...set, className: cx(className, child.props.className) } as Record<string, unknown>,
    content,
  );
}

/** One handler for two: `first`, then `second`; `second` alone without a first. */
function both(first: unknown, second: unknown): unknown {
  if (typeof first !== "function" || typeof second !== "function") return second;
  return (...args: unknown[]) => {
    first(...args);
    second(...args);
  };
}
