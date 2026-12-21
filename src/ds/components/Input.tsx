import {
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cx } from "../utils/cx";
import { useFieldControl } from "./Field";
import { IconButton } from "./IconButton";
import { EyeIcon, EyeOffIcon } from "./icons/EyeIcon";
import { Frame } from "./primitives/Frame";
import { Placeholder, type PlaceholderEffectProps } from "./primitives/Placeholder";
import { placeCaret, useBlockCaret } from "./useBlockCaret";
import { useShake } from "./useShake";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> &
  PlaceholderEffectProps & {
    /**
     * Prompt shown before the input: `true` shows ">", a string shows that
     * string, `false` shows nothing. Default (undefined): ">". Always
     * aria-hidden: screen readers read the label, not the prompt.
     */
    prompt?: boolean | string;
    /** Space between the prompt and the text, in --px. Default: `--prompt-gap`. */
    promptGap?: number;
    /** The prompt blinks, one tick lit, one off… Off by default. */
    promptBlink?: boolean;
    /** Invalid: aria-invalid (the Field message says why). */
    invalid?: boolean;
    /**
     * Replays the error shake each time this value changes (a counter of
     * failed attempts). Independent of `invalid`: a field can be invalid
     * without shaking.
     */
    shakeKey?: number | string;
    /** End of the input: unit, action… */
    suffix?: ReactNode;
    /**
     * Password input: a pixel eye toggles the text visible (aria-pressed,
     * aria-controls), disabled with the input.
     */
    revealable?: boolean;
    /** Corner radius in --px; unset: the global radius (toolbar, PixelStyleProvider). */
    radius?: number;
    ref?: Ref<HTMLInputElement>;
  };

/**
 * Pixel input: a Frame, `>` prompt, block caret that blinks and
 * inverts the covered letter. Focus shows by the caret alone: the field
 * keeps its ink, so a selection stays visible.
 */
export function Input({
  prompt = true,
  promptGap,
  promptBlink,
  invalid,
  shakeKey,
  suffix,
  revealable,
  className,
  radius,
  placeholderEffect,
  placeholderGlitch,
  ref,
  ...rest
}: Props): ReactElement {
  const a11y = useFieldControl(rest);
  const ownId = useId();
  const inputId = a11y.id ?? ownId;
  const [revealed, setRevealed] = useState(false);
  const reveal = revealable && rest.type === "password";
  const type = reveal && revealed ? "text" : rest.type;
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);
  const shownPrompt = prompt === true ? ">" : prompt || null;
  useBlockCaret(inputRef, caretRef);

  // A value set by React (reset…), or a switch to disabled or read-only,
  // triggers no event.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the value triggers the repositioning without being read
  useLayoutEffect(() => {
    if (inputRef.current && caretRef.current) placeCaret(inputRef.current, caretRef.current);
  }, [rest.value, type, rest.disabled, rest.readOnly]);

  useShake(boxRef, shakeKey);

  return (
    <Frame
      ref={boxRef}
      radius={radius}
      // Capped by the height (14 --px) with the stroke: straight sides.
      height={14}
      className={cx("pinput", className)}
      style={
        promptGap === undefined
          ? undefined
          : ({ "--prompt-gap": Math.max(0, Math.round(promptGap)) } as CSSProperties)
      }
    >
      {shownPrompt && (
        <span
          className={cx("select-none whitespace-pre", promptBlink && "prompt-blink")}
          aria-hidden="true"
        >
          {shownPrompt}
        </span>
      )}
      <span className="pfield">
        <input
          ref={inputRef}
          spellCheck={false}
          {...rest}
          {...a11y}
          id={inputId}
          type={type}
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
      <span ref={caretRef} className="pcaret" aria-hidden="true" />
      {reveal && (
        <IconButton
          aria-label={revealed ? "Hide password" : "Show password"}
          selected={revealed}
          aria-controls={inputId}
          disabled={rest.disabled}
          onClick={() => setRevealed((v) => !v)}
        >
          {revealed ? <EyeOffIcon /> : <EyeIcon />}
        </IconButton>
      )}
      {suffix}
    </Frame>
  );
}
