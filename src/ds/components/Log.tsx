import { type ReactElement, type ReactNode, useEffect, useRef } from "react";
import { playWave, type Wave } from "../styles/motion";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";

export type LogTone = "default" | "dim" | "inv";

export type LogLine = {
  id: string | number;
  text: ReactNode;
  /** `dim`: secondary; `inv`: result, inverted. */
  tone?: LogTone;
  /**
   * Action wave when the line appears (a result, a validation): `true` the
   * wave at its default length, a number its length in ticks, `false` or
   * omitted none.
   */
  wave?: Wave;
};

type Props = {
  lines: ReadonlyArray<LogLine>;
  /** Corner radius in --px; unset: the global radius (toolbar, PixelStyleProvider). */
  radius?: number;
  className?: string;
};

const TONE: Record<LogTone, string> = {
  default: "",
  dim: "opacity-55",
  inv: "pinv inline-block px-1",
};

/** Output log: a panel of terminal lines, announced to screen readers. */
export function Log({ lines, radius, className }: Props): ReactElement {
  return (
    <Frame
      radius={radius}
      className={cx("px-5 py-4 min-h-40 text-[16px] leading-tight", className)}
      aria-live="polite"
    >
      {lines.map((l) => (
        <Line key={l.id} line={l} />
      ))}
    </Frame>
  );
}

function Line({ line }: { line: LogLine }): ReactElement {
  const ref = useRef<HTMLSpanElement>(null);
  // A log line only waves when asked: omitted means none.
  const wave = line.wave ?? false;
  useEffect(() => {
    playWave(ref.current, wave);
  }, [wave]);
  return (
    <div className="whitespace-pre-wrap">
      <span ref={ref} className={TONE[line.tone ?? "default"]}>
        {line.text}
      </span>
    </div>
  );
}
