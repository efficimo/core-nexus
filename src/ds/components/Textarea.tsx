import {
  type ReactElement,
  type Ref,
  type TextareaHTMLAttributes,
  useLayoutEffect,
  useRef,
} from "react";
import { cx } from "../utils/cx";
import { useFieldControl } from "./Field";
import { Frame } from "./primitives/Frame";
import { Placeholder, type PlaceholderEffectProps } from "./primitives/Placeholder";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> &
  PlaceholderEffectProps & {
    /** Marks the field as errored: it shakes on every change (pass a counter to replay). */
    error?: boolean | number;
    /** `vertical`: the user can make it taller (1-bit grip). Default `none`. */
    resize?: "none" | "vertical";
    /** Code and JSON: no wrapping, two-space tabs, no spell check. */
    mono?: boolean;
    /** Corner radius in --px; unset: the global radius (toolbar, PixelStyleProvider). */
    radius?: number;
    ref?: Ref<HTMLTextAreaElement>;
  };

/**
 * Pixel multi-line field: the Input frame and states (focus inverts,
 * disabled dotted with dithered text, read-only solid), placeholder in the
 * dither with an optional effect. The caret is the native one in the token
 * colour: the block caret of Input measures a single line.
 */
export function Textarea({
  error,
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

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || !error) return;
    box.classList.remove("pinput-error");
    void box.offsetWidth;
    box.classList.add("pinput-error");
  }, [error]);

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
          aria-invalid={error || a11y["aria-invalid"] ? true : undefined}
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
