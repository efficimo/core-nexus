import type { ReactElement } from "react";
import { cx } from "../utils/cx";

type DotStatus = "connected" | "error" | "warn" | "disconnected";

type Props = {
  status: DotStatus;
  label?: string;
};

/**
 * Three --px square. Without color, the state is read from fill and
 * rhythm: solid that pulses (connected), solid that blinks fast (error),
 * dither (warning), outline (disconnected).
 */
const DOT: Record<DotStatus, string> = {
  connected: "bg-paper animate-blink-slow",
  error: "bg-paper animate-blink-fast",
  warn: "[background:var(--dither-50)]",
  disconnected: "shadow-[inset_0_0_0_var(--px)_var(--paper)]",
};

export function StatusDot({ status, label }: Props): ReactElement {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={cx("size-3 shrink-0", DOT[status])} />
      {label && <span className="text-[16px] leading-none tracking-wider uppercase">{label}</span>}
    </span>
  );
}
