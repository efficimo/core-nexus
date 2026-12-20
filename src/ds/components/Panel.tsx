import type { CSSProperties, ReactElement, ReactNode } from "react";
import { useOffscreenPause } from "../styles/motion";
import { cx } from "../utils/cx";
import { EmptyState } from "./EmptyState";
import { Loader } from "./Loader";
import { Frame } from "./primitives/Frame";
import { STATUS_LABEL, type Status, StatusGlyph } from "./status";
import { type GlitchOptions, type TextEffect, TypeText } from "./TypeText";
import { type Tone, ToneMark, toneInverted } from "./tone";

export type PanelProps = {
  children?: ReactNode;
  title?: string;
  /**
   * Semantic state, read from the header: a sign and a word (✓ OK,
   * ! Warning, ✕ Error), on the right. `status="error"` alone also sets
   * `tone="error"` (the former error panel).
   */
  status?: Status;
  /**
   * Gravity (tone.tsx): warning, the sign in outline and "!" before the
   * title; error and danger, the sign filled, "!!", the header inverted, and
   * role="alert" for error. No hatch: the hatch only means locked and busy.
   */
  tone?: Tone;
  /** Highlighted: the header is inverted (paper), merging into the stroke. */
  highlighted?: boolean;
  /** "Not now": a dotted stroke and the content in a 50 % dither. */
  disabled?: boolean;
  /**
   * "Blocked by a right or a condition": a solid stroke lined with a band of
   * hatch. Independent of `status`: a panel can be in error and locked.
   */
  locked?: boolean;
  /**
   * "In progress": the header hatch scrolls, labels on ink bands. The panel
   * is aria-busy and aria-disabled.
   */
  busy?: boolean;
  /**
   * Empty section: the whole panel is a window onto the page dither (one
   * frame, no nested EmptyState frame), its icon and label centred on ink
   * bands; the title sits on an ink band too. Replaces the children.
   */
  empty?: { label: string; icon?: ReactNode };
  /** Corner radius in --px; unset: the global radius (toolbar, PixelStyleProvider). */
  radius?: number;
  /** Stretches as a column: the body takes the remaining height. */
  grow?: boolean;
  /**
   * Body without any margin: for a list of `ListRow`, which carries its own.
   * The first and last rows touch the header and the stroke: a gap would show
   * as an ink band under an inverted (selected or hovered) row.
   */
  flush?: boolean;
  /** Effect of the title (`typewriter`, `glitch`). */
  effect?: TextEffect;
  /** Settings of the `glitch` effect. */
  glitch?: GlitchOptions;
  className?: string;
  style?: CSSProperties;
};

/** Inner edge of the locked band: the stroke plus two --px of hatch. */
const LOCK_BAND = "calc(var(--px) * 3)";

/** Height of the hatched header strip of a busy panel. */
const HATCH_HEAD = "48px";

/**
 * Framed section with a header. Without color, its state is read from the
 * header: a sign and a word for `status`, an inverted header when
 * `highlighted`, a hatched header for errors (labels on solid ink bands, to
 * stay readable). Opening with the cathode-ray switch-on is composed by the
 * caller: `<Crt open><Panel/></Crt>`.
 */
export function Panel({
  children,
  title,
  status,
  tone,
  highlighted,
  disabled,
  locked,
  busy,
  empty,
  radius,
  grow,
  flush,
  effect,
  glitch,
  className,
  style,
}: PanelProps): ReactElement {
  const t = tone ?? (status === "error" ? "error" : undefined);
  const pause = useOffscreenPause<HTMLDivElement>(!!busy);
  const inverted = (highlighted || toneInverted(t)) && !busy;
  const hatched = busy;
  // On the hatch, each label sits on a solid ink band.
  const band = hatched || empty ? "pband" : undefined;
  // The hatch is painted in the frame fill (clipped inside the stroke), over
  // the header height only: painted on the header, it would cover the stroke.
  // Locked: a solid stroke lined inside with a two --px band of hatch, like
  // a sealed frame. (A one --px hatched stroke would read as the dotted
  // stroke of disabled.) One ink layer over the hatch, cut to leave the
  // lock band on the sides.
  const top = locked ? LOCK_BAND : undefined;
  const side = locked ? LOCK_BAND : "0px";
  const bottom = locked ? LOCK_BAND : "0px";
  const fillStyle = top
    ? ({
        "--fill": `linear-gradient(var(--ink), var(--ink)) ${side} ${top} / calc(100% - 2 * ${side}) calc(100% - ${top} - ${bottom}) no-repeat, var(--hatch)`,
      } as CSSProperties)
    : undefined;
  return (
    <Frame
      as="section"
      radius={radius}
      fill={empty ? "dither-page" : undefined}
      className={cx(
        disabled && "[--stroke:var(--dots-stroke)] [&>*]:[mask:var(--dither-mask)]",
        grow && "flex flex-col",
        className,
      )}
      style={{ ...fillStyle, ...style }}
      aria-disabled={disabled || locked || busy || undefined}
      aria-busy={busy || undefined}
      role={t === "error" ? "alert" : undefined}
    >
      {/* Busy: a scrolling hatch strip under the header, inside the stroke. */}
      {busy && (
        <div
          ref={pause}
          aria-hidden="true"
          className="pbusy-strip"
          style={{ height: HATCH_HEAD }}
        />
      )}
      {(title || status || t) && (
        <header
          className={cx(
            "plabel flex items-center gap-3 px-5 pt-4 pb-3 leading-none",
            // Inverted header: the paper fill merges into the stroke, the
            // panel silhouette cuts its corners.
            inverted && "pinv pt-5",
            hatched && "h-12 pt-4 pb-0",
            grow && "shrink-0",
          )}
        >
          {t && (
            <span className={cx("inline-flex shrink-0 items-center gap-2", band)}>
              <ToneMark tone={t} />
            </span>
          )}
          {title && (
            // The title truncates inside its own band: truncated on the h3,
            // the overflow would cut the band's padding.
            <h3 className="flex-1 min-w-0">
              <span className={cx("inline-block max-w-full truncate align-middle", band)}>
                <TypeText {...glitch} text={title} effect={effect} />
              </span>
            </h3>
          )}
          {status && (
            <span className={cx("ml-auto inline-flex items-center gap-2", band)}>
              <StatusGlyph status={status} />
              {STATUS_LABEL[status]}
            </span>
          )}
        </header>
      )}
      {empty ? (
        // EmptyState bare pads by 4 --px; the panel keeps its 10 above and below.
        <div className={cx("py-6", grow && "flex-1 min-h-0")}>
          <EmptyState bare label={empty.label} icon={empty.icon} />
        </div>
      ) : (
        <div
          className={cx(
            !flush && "px-5 pb-5",
            !flush && (title || status ? "pt-2" : "pt-5"),
            grow && "flex-1 min-h-0",
          )}
        >
          {/* Busy with nothing to show yet: the Loader, centred. */}
          {busy && children == null ? (
            <div className="flex justify-center py-4">
              <Loader />
            </div>
          ) : (
            children
          )}
        </div>
      )}
    </Frame>
  );
}
