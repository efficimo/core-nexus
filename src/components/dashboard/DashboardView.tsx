import type { ReactElement, ReactNode } from "react";

type Props = { today: ReactNode; directives: ReactNode; implants: ReactNode };

/**
 * The Dashboard: who is away, and the tools under it; next to them, over
 * their whole height, what the user has to do. In one column when there is no
 * room for two: the tools then come last.
 */
export function DashboardView({ today, directives, implants }: Props): ReactElement {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-6 @min-[864px]:grid-cols-2 @min-[864px]:grid-rows-[auto_1fr]">
        <div className="min-w-0">{today}</div>
        <div className="min-w-0 @min-[864px]:col-start-2 @min-[864px]:row-span-2 @min-[864px]:row-start-1">
          {directives}
        </div>
        <div className="min-w-0">{implants}</div>
      </div>
    </div>
  );
}
