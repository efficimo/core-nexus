import { type RefObject, useLayoutEffect } from "react";
import { pxUnit } from "../styles/tokens";

// `animationstart`: the autofill-start animation (global.css) fires it when
// the browser fills the field, which sends no `input` event.
const EVENTS = [
  "input",
  "keyup",
  "keydown",
  "click",
  "focus",
  "blur",
  "select",
  "scroll",
  "animationstart",
] as const;

let ctx: CanvasRenderingContext2D | null = null;
function measure(): CanvasRenderingContext2D | null {
  ctx ??= document.createElement("canvas").getContext("2d");
  return ctx;
}

/**
 * Places an input's block caret on the character under the text caret, and
 * shows it there inverted, like a terminal. At the end of the text, an empty
 * block; with an empty input, it covers the first letter of the placeholder.
 *
 * The native caret is hidden (`caret-color: transparent`); the block always
 * blinks — it is a marker, not an animation — and stays lit while
 * typing.
 *
 * The block only shows while the input has the focus, and never on a
 * disabled or read-only input. Every listener goes through here, so none can
 * bring it back; focus places it again and restarts the blinking.
 */
export function placeCaret(input: HTMLInputElement, caret: HTMLElement): void {
  // Only a focused input has a caret: at rest, on hover or with a
  // placeholder, nothing is drawn and no letter is inverted. A disabled or
  // read-only input can never be typed in, so it has none either.
  const focused = document.activeElement === input;
  if (!focused || input.disabled || input.readOnly) {
    caret.hidden = true;
    caret.textContent = "";
    return;
  }
  const m = measure();
  if (!m) return;
  const cs = getComputedStyle(input);
  m.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  // A password input shows bullets, not the text.
  const shown = input.type === "password" ? "•".repeat(input.value.length) : input.value;
  const pos = input.selectionEnd ?? shown.length;
  const ch = shown ? shown.charAt(pos) : input.placeholder.charAt(0);
  const pad = pxUnit() / 2;

  caret.textContent = ch;
  caret.style.width = ch ? `${m.measureText(ch).width + pad * 2}px` : "";
  caret.style.top = `${input.offsetTop}px`;
  caret.style.height = `${input.offsetHeight}px`;
  caret.style.lineHeight = `${input.offsetHeight}px`;
  const x = m.measureText(shown.slice(0, pos)).width - input.scrollLeft - (ch ? pad : 0);
  const max = input.clientWidth - caret.offsetWidth;
  caret.style.left = `${input.offsetLeft + Math.max(0, Math.min(max, x))}px`;
  // A selection replaces the block.
  caret.hidden = input.selectionStart !== input.selectionEnd;
  // Restarts the blinking: the block stays lit while typing.
  caret.style.animation = "none";
  void caret.offsetWidth;
  caret.style.animation = "";
}

/** Wires {@link placeCaret} to the events of the input, the document and the fonts. */
export function useBlockCaret(
  inputRef: RefObject<HTMLInputElement | null>,
  caretRef: RefObject<HTMLElement | null>,
): void {
  useLayoutEffect(() => {
    const input = inputRef.current;
    const caret = caretRef.current;
    if (!input || !caret) return;

    let frame = 0;
    const place = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => placeCaret(input, caret));
    };
    const onSelection = () => {
      if (document.activeElement === input) place();
    };

    for (const ev of EVENTS) input.addEventListener(ev, place);
    document.addEventListener("selectionchange", onSelection);
    window.addEventListener("resize", place);
    const ro = new ResizeObserver(place);
    ro.observe(input);
    void document.fonts?.ready.then(place);
    placeCaret(input, caret);

    return () => {
      cancelAnimationFrame(frame);
      for (const ev of EVENTS) input.removeEventListener(ev, place);
      document.removeEventListener("selectionchange", onSelection);
      window.removeEventListener("resize", place);
      ro.disconnect();
    };
  }, [inputRef, caretRef]);
}
