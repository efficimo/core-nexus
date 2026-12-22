import type { ReactElement, ReactNode } from "react";

type Props = { today: ReactNode; directives: ReactNode; implants: ReactNode };

/** The Dashboard: who is away and what the user has to do, side by side when there is room; then the tools. */
export function DashboardView({ today, directives, implants }: Props): ReactElement {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))]">
        {today}
        {directives}
      </div>
      {implants}
    </div>
  );
}
