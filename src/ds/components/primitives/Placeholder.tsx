import type { ReactElement } from "react";
import { type GlitchOptions, type TextEffect, TypeText } from "../TypeText";

/** Placeholder effect props, shared by Input and Textarea. */
export type PlaceholderEffectProps = {
  /** Effect of the placeholder while the field is empty. Default `none`. */
  placeholderEffect?: TextEffect;
  /** Settings of the `glitch` placeholder effect (encode, timing, preserve, seed…). */
  placeholderGlitch?: GlitchOptions;
};

/**
 * The placeholder overlay of a field (`.pph`, global.css): the text in the
 * 50 % dither, animated or not, aria-hidden (the native placeholder stays,
 * transparent, for assistive tech). Two layers: the animation, and the
 * plain text shown on focus, so the block caret inverts a real letter.
 */
export function Placeholder({
  text,
  placeholderEffect = "none",
  placeholderGlitch,
}: PlaceholderEffectProps & { text: string }): ReactElement {
  return (
    <span className="pph" aria-hidden="true">
      {placeholderEffect !== "none" && (
        <span className="pph-live">
          <TypeText {...placeholderGlitch} text={text} effect={placeholderEffect} />
        </span>
      )}
      <span className="pph-still">{text}</span>
    </span>
  );
}
