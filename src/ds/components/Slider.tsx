import type { ReactElement } from "react";
import { Button } from "./Button";
import { Stepper } from "./Stepper";

type Props = {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  onClear?: () => void;
  display?: string | number;
  /** Name of the quantity, for accessible labels. */
  label?: string;
};

/**
 * Numeric setting. The native slider (`input[type=range]`) cannot be drawn
 * in pixels: this is a {@link Stepper}, with an optional reset.
 */
export function Slider({
  min,
  max,
  step,
  value,
  onChange,
  onClear,
  display,
  label = "value",
}: Props): ReactElement {
  return (
    <div className="flex items-center gap-3">
      <Stepper
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={onChange}
        display={display}
        label={label}
      />
      {onClear && (
        <Button variant="ghost" aria-label={`Clear: ${label}`} onClick={onClear}>
          ✕
        </Button>
      )}
    </div>
  );
}
