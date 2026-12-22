import { EmptyState, Panel } from "@core-nexus/ds";
import type { ReactElement, ReactNode } from "react";

type Props = {
  /** The page's name, in the panel's header. */
  title: string;
  /** The page's icon, over the label. */
  icon: ReactNode;
  /** What the state is, in a few words. */
  label: string;
  /** Why, or what to do about it. */
  text?: ReactNode;
  /** Something failed: the panel says so. */
  error?: boolean;
  /** The ways out: one button or more. */
  children?: ReactNode;
};

/**
 * A page that has nothing to show but the state it is in (locked, not
 * connected, failed, nothing chosen): the state, why, and the way out.
 */
export function StatePanel({ title, icon, label, text, error, children }: Props): ReactElement {
  return (
    <Panel title={title} status={error ? "error" : undefined}>
      <div className="flex flex-col items-center gap-4 p-6 text-[16px]">
        <EmptyState label={label} icon={icon} />
        {text && <p className="max-w-[60ch] text-center [overflow-wrap:anywhere]">{text}</p>}
        {children && <div className="flex flex-wrap justify-center gap-3">{children}</div>}
      </div>
    </Panel>
  );
}
