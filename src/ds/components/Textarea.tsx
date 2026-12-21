import { type ReactElement, type Ref, type TextareaHTMLAttributes, useRef } from "react";
import { cx } from "../utils/cx";
import { useFieldControl } from "./Field";
import { Frame } from "./primitives/Frame";
import { Placeholder, type PlaceholderEffectProps } from "./primitives/Placeholder";
import { useShake } from "./useShake";

export const TEXTAREA_RESIZES = ["none", "vertical"] as const;
export type TextareaResize = (typeof TEXTAREA_RESIZES)[number];

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> &
  PlaceholderEffectProps & {
    /** Invalid: aria-invalid (the Field message says why). */
    invalid?: boolean;
    /**
     * Replays the error shake each time this value changes (a counter of
     * failed attempts). Independent of `invalid`: a field can be invalid
     * without shaking.
     */
    shakeKey?: number | string;
    /** `vertical`: the user can make it taller (1-bit grip). Default `none`. */
    resize?: TextareaResize;
    /** Code and JSON: no wrapping, two-space tabs, no spell check. */
    mono?: boolean;
    /** Corner radius in --px; unset: the global radius (toolbar, PixelStyleProvider). */
    radius?: number;
    ref?: Ref<HTMLTextAreaElement>;
  };

/**
 * Pixel multi-line field: the Input frame and states (focus: the caret,
 * disabled dotted with dithered text, read-only solid), placeholder in the
 * dither with an optional effect. The caret is the native one in the token
 * colour: the block caret of Input measures a single line.
 */
export function Textarea({
  invalid,
  shakeKey,
  resize = "none",
  mono,
  radius,
  rows = 4,
  className,
  placeholderEffect,
  placeholderGlitch,
  ref,
  ...rest
}: Props): ReactElement {
  const boxRef = useRef<HTMLDivElement>(null);
  const a11y = useFieldControl(rest);

  useShake(boxRef, shakeKey);

  return (
    <Frame
      ref={boxRef}
      radius={radius}
      className={cx(
        "ptextarea",
        resize === "vertical" && "ptextarea-resize",
        mono && "ptextarea-mono",
        className,
      )}
    >
      <span className="pfield">
        <textarea
          ref={ref}
          rows={rows}
          spellCheck={mono ? false : undefined}
          {...rest}
          {...a11y}
          aria-invalid={invalid || a11y["aria-invalid"] ? true : undefined}
        />
        {rest.placeholder && (
          <Placeholder
            text={rest.placeholder}
            placeholderEffect={placeholderEffect}
            placeholderGlitch={placeholderGlitch}
          />
        )}
      </span>
    </Frame>
  );
}
