import type { ReactElement } from "react";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";

/**
 * The gravity of a message, one prop for every component (Panel, Toast,
 * Dialog, Tag, Field). Not drawn with the hatch, which only means locked
 * and busy, but with a pixel warning sign and exclamation marks:
 * - info: no sign, no prefix, only the hidden "Note:";
 * - warning: the sign in outline, "!" before the title, the frame as is;
 * - error: the sign filled (the mark cut out), "!!", the header inverted;
 * - danger: drawn as error; it differs by its role (a destructive action:
 *   alertdialog), not by its look.
 * The sign and the prefix are aria-hidden: a visually hidden label ("Warning:",
 * "Error:") carries the meaning.
 */
export const TONES = ["info", "warning", "error", "danger"] as const;
export type Tone = (typeof TONES)[number];

export const TONE_LABEL: Record<Tone, string> = {
  info: "Note:",
  warning: "Warning:",
  error: "Error:",
  danger: "Danger:",
};

const PREFIX: Record<Tone, string> = { info: "", warning: "!", error: "!!", danger: "!!" };

/** Error and danger invert their header (paper ground, ink text). */
export function toneInverted(tone: Tone | undefined): boolean {
  return tone === "error" || tone === "danger";
}

/** The warning sign (assets/icons): outline for warning, filled for error and danger; none for info. */
export function ToneIcon({ tone, cell = 1 }: { tone: Tone; cell?: number }): ReactElement | null {
  if (tone === "info") return null;
  return (
    <PixelIcon
      def={ICONS[tone === "warning" ? "warning" : "error"]}
      scale={cell}
      className="shrink-0"
    />
  );
}

/**
 * What goes before a title or a message: the hidden label, the sign and the
 * "!" / "!!" prefix (both aria-hidden). `sign={false}` leaves the icon out
 * (a tag, too small for it).
 */
export function ToneMark({ tone, sign = true }: { tone: Tone; sign?: boolean }): ReactElement {
  return (
    <>
      <span className="sr-only">{TONE_LABEL[tone]} </span>
      {sign && <ToneIcon tone={tone} />}
      {PREFIX[tone] && <span aria-hidden="true">{PREFIX[tone]}</span>}
    </>
  );
}
