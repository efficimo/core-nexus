import type { ReactElement, ReactNode } from "react";
import { Button } from "./Button";

type Option<T extends string> = {
  value: T;
  label: ReactNode;
  title?: string;
  /** Locks this option only. */
  disabled?: boolean;
};

type Props<T extends string> = {
  options: ReadonlyArray<Option<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Accessible name of the group. */
  label?: string;
  /** Locks the whole group (a disabled fieldset disables its buttons). */
  disabled?: boolean;
};

/**
 * Segmented control: solid compact buttons, the chosen one is shown
 * inverted (`aria-pressed`).
 */
export function ToggleGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled,
}: Props<T>): ReactElement {
  return (
    <fieldset
      className="flex flex-wrap items-center gap-2 border-0 min-w-0"
      aria-label={label}
      disabled={disabled}
    >
      {options.map((opt) => (
        <Button
          key={opt.value}
          size="sm"
          variant="primary"
          title={opt.title}
          disabled={opt.disabled}
          aria-pressed={value === opt.value}
          className="min-w-10 px-2"
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </Button>
      ))}
    </fieldset>
  );
}
