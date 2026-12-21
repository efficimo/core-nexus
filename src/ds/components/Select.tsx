import type { ReactElement, Ref, SelectHTMLAttributes } from "react";
import { cx } from "../utils/cx";
import { useFieldControl } from "./Field";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { Frame } from "./primitives/Frame";

export type SelectOption = { value: string; label: string; disabled?: boolean };

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  options: ReadonlyArray<SelectOption>;
  /** Invalid: aria-invalid (the Field message says why). */
  invalid?: boolean;
  /** Corner radius in --px; unset: the global radius. */
  radius?: number;
  ref?: Ref<HTMLSelectElement>;
};

/**
 * Pixel select: the native <select> in the Input's frame, a pixel chevron on
 * the right. Native for its keyboard, its screen-reader support and its list
 * on mobile: the open list is the platform's, drawn in the phosphor's colours.
 * Like the Input, focus does not invert it: the chevron becomes the caret,
 * a paper block, and the field keeps its ink.
 */
export function Select({ options, invalid, radius, className, ref, ...rest }: Props): ReactElement {
  const a11y = useFieldControl(rest);
  return (
    <Frame radius={radius} height={14} className={cx("pinput pselect", className)}>
      <select
        ref={ref}
        {...rest}
        {...a11y}
        aria-invalid={invalid || a11y["aria-invalid"] ? true : undefined}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <PixelIcon
        def={ICONS.down}
        scale={2}
        className="pselect-chevron pointer-events-none shrink-0"
      />
    </Frame>
  );
}
