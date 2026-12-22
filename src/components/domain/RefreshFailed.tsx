import { Button, Frame, StatusGlyph } from "@core-nexus/ds";
import type { ReactElement } from "react";

type Props = {
  /** Why the refresh failed. */
  message: string;
  /** Fetching again. */
  busy?: boolean;
  onRetry?: () => void;
};

/**
 * Next to data already shown, when fetching them again failed: the data
 * stay, this says they may be out of date, and why.
 */
export function RefreshFailed({ message, busy, onRetry }: Props): ReactElement {
  return (
    <Frame
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-[15px]"
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <StatusGlyph status="error" />
        <span className="min-w-0 [overflow-wrap:anywhere]">Not up to date. {message}</span>
      </span>
      {onRetry && (
        <Button size="sm" busy={busy} onClick={onRetry}>
          Retry
        </Button>
      )}
    </Frame>
  );
}
