import type { ReactElement } from "react";
import { useOffscreenPause } from "../styles/motion";
import { cx } from "../utils/cx";
import type { Status } from "./status";

export type DotStatus = Status | "off";

type Props = {
  status: DotStatus;
  label?: string;
};

/**
 * Three --px square. Without color, the state is read from fill and
 * rhythm: solid that blinks slowly (ok, a live link), solid that blinks
 * fast (error), dither (warning), outline (off).
 */
const DOT: Record<DotStatus, string> = {
  ok: "bg-paper animate-blink-slow",
  error: "bg-paper animate-blink-fast",
  warn: "[background:var(--dither-50)]",
  off: "shadow-[inset_0_0_0_var(--px)_var(--paper)]",
};

export function StatusDot({ status, label }: Props): ReactElement {
  const pause = useOffscreenPause<HTMLSpanElement>(status === "ok" || status === "error");
  return (
    <span className="inline-flex items-center gap-2">
      <span ref={pause} className={cx("size-3 shrink-0", DOT[status])} />
      {label && <span className="text-[16px] leading-none tracking-wider uppercase">{label}</span>}
    </span>
  );
}
