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
 * component's props merged in (classes joined, the child's own handlers and
 * props kept) and the component's content inside. Lets a design-system
 * component take the application's router link without importing the router.
 */
export function Slot({ children, content, className, ...props }: SlotProps): ReactElement | null {
  const child = Children.only(children);
  if (!isValidElement<{ className?: string }>(child)) return null;
  // Unset props are left out: an undefined handler would wipe the child's own.
  const set = Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined));
  return cloneElement(
    child,
    { ...set, className: cx(className, child.props.className) } as Record<string, unknown>,
    content,
  );
}
