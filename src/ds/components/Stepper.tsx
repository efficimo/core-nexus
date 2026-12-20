import type { ReactElement, ReactNode } from "react";
import { Button } from "./Button";

type Props = {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Displayed value, if it differs from `value` (unit, rounding…). */
  display?: ReactNode;
  /** Name of the quantity, for the buttons' accessible labels. */
  label: string;
  /** Locks both buttons. */
  disabled?: boolean;
};

/** Stepper: two compact buttons framing the value. Reaching a bound locks its button. */
export function Stepper({
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  label,
  disabled,
}: Props): ReactElement {
  // Rounded to the step: avoids the 0.30000000000000004 of decimal steps.
  const snap = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant="primary"
        aria-label={`Decrease: ${label}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(snap(value - step))}
      >
        −
      </Button>
      <output className="font-display text-[14px] min-w-[3ch] text-center" aria-live="polite">
        {display ?? value}
      </output>
      <Button
        size="sm"
        variant="primary"
        aria-label={`Increase: ${label}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(snap(value + step))}
      >
        +
      </Button>
    </div>
  );
}
