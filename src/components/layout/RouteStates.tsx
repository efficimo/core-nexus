import { Button, DuckLoader, Tag } from "@core-nexus/ds";
import type { ErrorComponentProps } from "@tanstack/react-router";
import type { ReactElement } from "react";

/**
 * Route states shared by the whole application.
 *
 * Pages consume their data with `useSuspenseQuery` behind a route
 * `loader`: they never see a pending or error state themselves, the router
 * renders these two components in place of the `Outlet`. Wiring them once
 * on the router applies them to every route, present and future.
 */

const WRAP = "flex flex-col items-center justify-center gap-4 py-14 px-4";

export function RoutePending(): ReactElement {
  return (
    <div className={WRAP}>
      <DuckLoader label="Loading data…" />
      <span className="font-display text-[11px] tracking-ultra uppercase">Reading the Nexus…</span>
    </div>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps): ReactElement {
  return (
    <div className={WRAP}>
      <DuckLoader variant="glitch" label="Error" />
      <Tag status="error">Read failed</Tag>
      {/* The raw message helps with diagnosis: the errors expected here are
          decryption or schema failures, not sensitive data. */}
      <span className="max-w-[32rem] text-center text-[16px]">{error.message}</span>
      <Button variant="solid" onClick={reset}>
        Retry
      </Button>
    </div>
  );
}
