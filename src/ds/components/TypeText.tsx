import {
  EncodePreset,
  type EncodePresetName,
  type FrameToken,
  type TimingPresetName,
} from "@tejerka/glitchspeak";
import { useGlitchSpeak } from "@tejerka/glitchspeak-react";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { reducedMotion, TICK_MS, usePageHidden } from "../styles/motion";
import { cx } from "../utils/cx";

export const TEXT_EFFECTS = ["none", "typewriter", "glitch"] as const;
export type TextEffect = (typeof TEXT_EFFECTS)[number];
export type GlitchEncode = Extract<
  EncodePresetName,
  "clean" | "subtle" | "glitch" | "scrambled" | "corrupted"
>;
export type GlitchTiming = Extract<
  TimingPresetName,
  "instant" | "steady" | "human" | "nervous" | "corrupted"
>;
export const GLITCH_ENCODES: readonly GlitchEncode[] = [
  "clean",
  "subtle",
  "glitch",
  "scrambled",
  "corrupted",
];
export const GLITCH_TIMINGS: readonly GlitchTiming[] = [
  "instant",
  "steady",
  "human",
  "nervous",
  "corrupted",
];

/** Settings of the `glitch` effect (glitchspeak). */
export type GlitchOptions = {
  /** Intensity: how much of the text turns into code. Default `subtle`. */
  encode?: GlitchEncode;
  /** Rhythm of the typing. Default `human`. */
  timing?: GlitchTiming;
  /** Words never leeted (proper nouns, identifiers), case-insensitive. */
  preserve?: readonly string[];
  /** Same seed, same code. Default: a hash of the text. */
  seed?: number;
  /** Spreads the words over N lines. */
  lines?: number;
  /** Words decoded back at the end: `last-word` (default), `all` or `none`. */
  resolve?: "last-word" | "all" | "none";
  /** Shows the block caret while typing. Default true. */
  cursor?: boolean;
  /** Plays again after a pause; a number is that pause in ms (default 2400). */
  loop?: boolean | number;
};

export type TypeTextProps = GlitchOptions & {
  /** Plain text only: mixed content has no effect. */
  text: string;
  /** `typewriter` types the text; `glitch` compiles it (glitchspeak). Default `none`. */
  effect?: TextEffect;
  /** Typewriter: characters per tick (about 2). */
  speed?: number;
};

/**
 * Text with an optional effect: typed, or compiled into pseudo-code
 * (glitchspeak) that decodes back. Screen readers always get the plain text
 * at once (a visually hidden copy); only the visible copy is animated. Under
 * reduced motion the plain text is shown at once, with no effect.
 */
export function TypeText({ effect = "none", ...props }: TypeTextProps): ReactElement {
  if (effect === "none" || reducedMotion()) return <>{props.text}</>;
  return effect === "glitch" ? <GlitchText {...props} /> : <Typewriter {...props} />;
}

// The visible copy and the plain text share one grid cell: the box is as
// large as the larger of the two, so the line never collapses mid-animation.
function Stack({ text, children }: { text: string; children: ReactElement }): ReactElement {
  return (
    <span className="inline-grid max-w-full align-bottom *:[grid-area:1/1]">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="invisible whitespace-pre-wrap">
        {text}
      </span>
      {children}
    </span>
  );
}

// A paper block in difference mode: the exact inverse of what it covers, on
// ink as on paper (inverted headers). The caret of inputs.
const CARET =
  "relative after:content-[''] after:absolute after:inset-0 after:bg-paper after:mix-blend-difference";
const BLINK = "after:animate-blink";

function Typewriter({ text, speed = 2 }: TypeTextProps): ReactElement {
  const [count, setCount] = useState(0);
  // A hidden page stops the typing; it resumes where it was.
  const hidden = usePageHidden();

  // A new text starts over (reset during render, not in an effect).
  const [typed, setTyped] = useState(text);
  if (typed !== text) {
    setTyped(text);
    setCount(0);
  }

  useEffect(() => {
    if (hidden) return;
    const step = Math.max(1, Math.round(speed));
    const id = setInterval(() => {
      setCount((c) => {
        const next = Math.min(text.length, c + step);
        if (next >= text.length) clearInterval(id);
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [text, speed, hidden]);

  const typing = count < text.length;
  return (
    <Stack text={text}>
      <span aria-hidden="true" className="whitespace-pre-wrap">
        {text.slice(0, count)}
        {typing && (
          <span className={cx(CARET, BLINK)}>
            {text[count] === " " ? "\u00a0" : (text[count] ?? "\u00a0")}
          </span>
        )}
      </span>
    </Stack>
  );
}

// Composed presets are cached by value, so the reference handed to
// glitchspeak stays stable between renders: a new one restarts the animation.
const presets = new Map<string, EncodePreset>();
function encodePreset(encode: GlitchEncode, preserve: readonly string[] | undefined) {
  if (!preserve?.length) return encode;
  const key = `${encode}\u0000${preserve.join("\u0000")}`;
  let preset = presets.get(key);
  if (!preset) {
    preset = EncodePreset.from(encode).extends({ leet: { preserve: [...preserve] } });
    presets.set(key, preset);
  }
  return preset;
}

const LOOP_HOLD = 2400;

function GlitchText({
  text,
  encode = "subtle",
  timing = "human",
  preserve,
  seed,
  lines,
  resolve,
  cursor = true,
  loop,
}: TypeTextProps): ReactElement {
  const hold = loop === true ? LOOP_HOLD : typeof loop === "number" ? loop : null;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { frame, player } = useGlitchSpeak(text, {
    encode: encodePreset(encode, preserve),
    timing,
    seed,
    lines,
    resolve,
    // Reduced motion never gets here (TypeText shows the plain text).
    reducedMotion: "never",
    onDone: () => {
      clearTimeout(timer.current);
      if (hold !== null) timer.current = setTimeout(() => player.restart(), hold);
    },
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const done = frame.phase === "done";
  return (
    <Stack text={text}>
      <span aria-hidden="true" className="whitespace-pre-wrap" data-phase={frame.phase}>
        {frame.lines.map((line, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines have no identity but their rank
          <span key={i}>
            {i > 0 && <br />}
            {line.map((token, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: tokens are rebuilt on every frame
              <Token key={j} token={token} />
            ))}
          </span>
        ))}
        {cursor && !done && <span className={cx(CARET, BLINK)}>{"\u00a0"}</span>}
      </span>
    </Stack>
  );
}

// 1-bit rendering of the token kinds: code glyphs and resolved words in the
// paper colour, noise in a 50 % dither (the only grey), a mistype inverted.
function Token({ token }: { token: FrameToken }): ReactElement {
  if (token.mistyped) return <span className={CARET}>{token.text}</span>;
  if (token.kind === "noise")
    return <span className="[mask:var(--dither-mask)]">{token.text}</span>;
  return <>{token.text}</>;
}
