import type { CSSProperties, ReactElement } from "react";
import { useOffscreenPause } from "../styles/motion";
import { clipVars, px } from "../styles/pixel";
import {
  RULE_VARIANTS,
  type RuleVariant,
  usePixelRadius,
  usePixelStyle,
} from "../styles/pixelStyle";
import { cx } from "../utils/cx";

export { RULE_VARIANTS, type RuleVariant };
export const RULE_ORIENTATIONS = ["horizontal", "vertical"] as const;
export type RuleOrientation = (typeof RULE_ORIENTATIONS)[number];

type Props = {
  /** Undefined: the theme default (PixelStyleProvider `rule`, dots). */
  variant?: RuleVariant;
  orientation?: RuleOrientation;
  /** Thickness, in --px. Undefined: the theme default (1). */
  thickness?: number;
  /** Space between two dots or dashes (or between the two lines of `double`), in --px. Undefined: the theme default (1). */
  gap?: number;
  /** Length of a dash, in --px. Undefined: the theme default (3). */
  dash?: number;
  /** Stepped ends, following --r, capped by the thickness. */
  caps?: boolean;
  /**
   * The pattern runs along the line, one --px every `--rule-ticks` ticks
   * (dots, dash, hatch). Off by default.
   */
  animate?: boolean;
  /** A separator for assistive tech; `false` for a purely decorative line. */
  semantic?: boolean;
  className?: string;
  style?: CSSProperties;
};

const u = px;

/**
 * Rule: the one line of the style — section titles, list separators, the
 * edges of the layout bands. Every length is a whole number of --px, every
 * pattern has a whole period, so the line never shows a seam, still or
 * running. Defaults come from the theme (usePixelStyle); props override them.
 */
export function Rule({
  variant,
  orientation = "horizontal",
  thickness,
  gap,
  dash,
  caps,
  animate,
  semantic = true,
  className,
  style,
}: Props): ReactElement {
  const { rule } = usePixelStyle();
  const v: RuleVariant = variant ?? rule.variant;
  const t = Math.max(1, Math.round(thickness ?? rule.thickness));
  const g = Math.max(1, Math.round(gap ?? rule.gap));
  const d = Math.max(1, Math.round(dash ?? rule.dash));
  const h = orientation === "horizontal";
  // Along the line, and across it.
  const along = h ? "90deg" : "180deg";
  const across = h ? "180deg" : "90deg";
  const P = "var(--paper)";
  const T = "transparent";

  let background: string;
  let size = t;
  let period = 0;
  switch (v) {
    case "solid":
      background = P;
      break;
    case "dots":
      // Square dots: as long as the line is thick.
      period = t + g;
      background = `repeating-linear-gradient(${along}, ${P} 0 ${u(t)}, ${T} 0 ${u(period)})`;
      break;
    case "dash":
      period = d + g;
      background = `repeating-linear-gradient(${along}, ${P} 0 ${u(d)}, ${T} 0 ${u(period)})`;
      break;
    case "double":
      size = 2 * t + g;
      background = `linear-gradient(${across}, ${P} 0 ${u(t)}, ${T} 0 ${u(t + g)}, ${P} 0)`;
      break;
    case "hatch":
      // Running, it is the busy hatch: same spacing as the still one, a whole tile.
      background = animate ? "var(--hatch-busy, var(--hatch))" : "var(--hatch)";
      break;
    case "dither":
      // The page dither as a line: one screen pixel every four --px, like the
      // dots of the page background, on the middle of the line. (The page
      // dither itself is one dot every four --px in both directions: a thin
      // line would mostly fall between its rows and show nothing.)
      background = `repeating-linear-gradient(${along}, ${P} 0 1px, ${T} 0 ${u(4)}) center / ${
        h ? "100% 1px" : "1px 100%"
      } no-repeat`;
      break;
  }

  const runs = animate && (v === "dots" || v === "dash" || v === "hatch");
  const capped = usePixelRadius(undefined, size);
  const pause = useOffscreenPause<HTMLSpanElement>(runs);
  const r = caps ? capped : 0;
  const a11y = semantic
    ? { role: "separator" as const, "aria-orientation": orientation }
    : { "aria-hidden": true as const };
  return (
    <span
      ref={pause}
      {...a11y}
      className={cx(
        "block shrink-0",
        h ? "w-full" : "self-stretch",
        caps && "pclip",
        runs && (v === "hatch" ? "hatch-run" : h ? "rule-run-x" : "rule-run-y"),
        className,
      )}
      style={
        {
          [h ? "height" : "width"]: u(size),
          // Running: the pattern goes on the moving layer (global.css,
          // "Running patterns"), not on the line itself.
          ...(runs ? { "--run-bg": background } : { background }),
          ...(caps ? clipVars(r) : {}),
          ...(runs && period ? { "--rule-period": period } : {}),
          ...style,
        } as CSSProperties
      }
    />
  );
}
