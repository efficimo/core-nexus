import type { ReactElement, ReactNode } from "react";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";

type Props = {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Displayed value, if it differs from `value` (unit, rounding, "—"…). */
  display?: ReactNode;
  /** Name of the quantity, for the buttons' accessible labels. */
  label: string;
  /** Locks every button. */
  disabled?: boolean;
  /**
   * Reset: a pixel cross after the value, labelled "Clear: <label>". Omitted:
   * no cross (pass it only while there is something to clear).
   */
  onClear?: () => void;
};

/**
 * Numeric setting: two compact buttons framing the value, the native slider
 * (`input[type=range]`) being impossible to draw in pixels. Reaching a bound
 * locks its button; `onClear` adds a reset.
 */
export function Stepper({
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  label,
  disabled,
  onClear,
}: Props): ReactElement {
  // Rounded to the step: avoids the 0.30000000000000004 of decimal steps.
  const snap = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        aria-label={`Decrease: ${label}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(snap(value - step))}
      >
        <PixelIcon def={ICONS.minus} scale={2} />
      </Button>
      <output className="font-display text-[14px] min-w-[3ch] text-center" aria-live="polite">
        {display ?? value}
      </output>
      <Button
        size="sm"
        aria-label={`Increase: ${label}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(snap(value + step))}
      >
        <PixelIcon def={ICONS.plus} scale={2} />
      </Button>
      {onClear && (
        <IconButton aria-label={`Clear: ${label}`} disabled={disabled} onClick={onClear}>
          <PixelIcon def={ICONS.cross} scale={2} />
        </IconButton>
      )}
    </div>
  );
}
