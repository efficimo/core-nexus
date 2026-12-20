import type { CSSProperties, ReactElement, ReactNode } from "react";
import { cx } from "../utils/cx";
import { Crt } from "./Crt";
import { EmptyState } from "./EmptyState";
import { Frame } from "./primitives/Frame";
import { type GlitchOptions, type TextEffect, TypeText } from "./TypeText";

type PanelVariant = "default" | "accent" | "success" | "error" | "warn" | "disabled" | "locked";

type Props = {
  children?: ReactNode;
  variant?: PanelVariant;
  title?: string;
  /**
   * Empty section: the whole panel is a window onto the page dither (one
   * frame, no nested EmptyState frame), its icon and label centred on ink
   * bands; the title sits on an ink band too. Replaces the children.
   */
  empty?: { label: string; icon?: ReactNode };
  /** Corner radius in --px; unset: the global radius (toolbar, PixelStyleProvider). */
  radius?: number;
  fill?: boolean;
  /**
   * Body without any margin: for a list of `ListRow`, which carries its own.
   * The first and last rows touch the header and the stroke: a gap would show
   * as an ink band under an inverted (selected or hovered) row.
   */
  flush?: boolean;
  /** "In progress": the header hatch scrolls, labels on ink bands. */
  busy?: boolean;
  /**
   * Opening and closing with the cathode-ray switch-on. Omitted: the panel
   * is simply there. `false` plays the closing, then removes the panel.
   */
  open?: boolean;
  /** Called once the closing is over. */
  onClosed?: () => void;
  /** Effect of the title (`typewriter`, `glitch`). */
  effect?: TextEffect;
  /** Settings of the `glitch` effect. */
  glitch?: GlitchOptions;
  className?: string;
  style?: CSSProperties;
};

/**
 * Without color, a panel's state is read from its header: a sign and a word
 * for states, an inverted header for highlighting, a hatched header
 * for errors (labels on solid ink bands, to stay readable). Disabled ("not
 * now"): a dotted stroke and the content in a 50 % dither. Locked ("blocked
 * by a right or a condition"): a solid stroke lined with a band of hatch.
 */
const STATE: Partial<Record<PanelVariant, string>> = {
  success: "✓ OK",
  error: "✕ Error",
  warn: "! Warning",
};

/** Inner edge of the locked band: the stroke plus two --px of hatch. */
const LOCK_BAND = "calc(var(--px) * 3)";

/** Height of the hatched header of the error panel. */
const HATCH_HEAD = "48px";

export function Panel({
  children,
  variant = "default",
  title,
  empty,
  radius,
  fill,
  flush,
  busy,
  open,
  onClosed,
  effect,
  glitch,
  className,
  style,
}: Props): ReactElement {
  const state = STATE[variant];
  const inverted = variant === "accent" && !busy;
  const hatched = variant === "error" || busy;
  // On the hatch, each label sits on a solid ink band.
  const band = hatched || empty ? "pband px-1 py-0.5" : undefined;
  // The hatch is painted in the frame fill (clipped inside the stroke), over
  // the header height only: painted on the header, it would cover the stroke.
  // Locked: a solid stroke lined inside with a two --px band of hatch, like
  // a sealed frame. (A one --px hatched stroke would read as the dotted
  // stroke of disabled.)
  const lockedFill =
    variant === "locked"
      ? ({
          "--fill": `linear-gradient(var(--ink), var(--ink)) ${LOCK_BAND} ${LOCK_BAND} / calc(100% - 2 * ${LOCK_BAND}) calc(100% - 2 * ${LOCK_BAND}) no-repeat, var(--hatch)`,
        } as CSSProperties)
      : undefined;
  const fillStyle =
    variant === "error" && !busy
      ? ({
          "--fill": `linear-gradient(var(--ink), var(--ink)) 0 ${HATCH_HEAD} / 100% 100% no-repeat, var(--hatch)`,
        } as CSSProperties)
      : undefined;
  // With a CRT opening, the wrapper is the element in the layout: it takes
  // the className and the style (flex-basis…), the section takes neither.
  const outer = open === undefined;
  const panel = (
    <Frame
      as="section"
      radius={radius}
      fill={empty ? "dither-page" : undefined}
      className={cx(
        variant === "disabled" && "[--stroke:var(--dots-stroke)] [&>*]:[mask:var(--dither-mask)]",

        fill && "flex flex-col",
        outer && className,
      )}
      style={{ ...fillStyle, ...lockedFill, ...(outer ? style : undefined) }}
      aria-disabled={variant === "disabled" || variant === "locked" || undefined}
      aria-busy={busy || undefined}
    >
      {/* Busy: a scrolling hatch strip under the header, inside the stroke. */}
      {busy && <div aria-hidden="true" className="busy-strip" style={{ height: HATCH_HEAD }} />}
      {(title || state) && (
        <header
          className={cx(
            "plabel flex items-center gap-3 px-5 pt-4 pb-3 leading-none",
            // Inverted header: the paper fill merges into the stroke, the
            // panel silhouette cuts its corners.
            inverted && "pinv pt-5",
            hatched && "h-12 pt-4 pb-0",
            fill && "shrink-0",
          )}
        >
          {title && (
            <h3 className="flex-1 min-w-0 truncate">
              <span className={band}>
                <TypeText {...glitch} text={title} effect={effect} />
              </span>
            </h3>
          )}
          {state && <span className={cx("ml-auto", band)}>{state}</span>}
        </header>
      )}
      {empty ? (
        <div className={cx(fill && "flex-1 min-h-0")}>
          <EmptyState bare label={empty.label} icon={empty.icon} />
        </div>
      ) : (
        <div
          className={cx(
            !flush && "px-5 pb-5",
            !flush && (title || state ? "pt-2" : "pt-5"),
            fill && "flex-1 min-h-0",
          )}
        >
          {children}
        </div>
      )}
    </Frame>
  );
  if (open === undefined) return panel;
  return (
    <Crt open={open} onClosed={onClosed} radius={radius} className={className} style={style}>
      {panel}
    </Crt>
  );
}
