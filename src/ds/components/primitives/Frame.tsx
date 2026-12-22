import type { ComponentPropsWithRef, CSSProperties, ElementType, ReactElement } from "react";
import { useOffscreenPause } from "../../styles/motion";
import { useFrameVars } from "../../styles/pixelStyle";
import { cx } from "../../utils/cx";

/** What fills the frame, inside the stroke. */
export type FrameFill = "ink" | "paper" | "hatch" | "dither-25" | "dither-50" | "dither-page";
/** The stroke: solid paper, hatch (locked), dots (disabled), or none. */
export type FrameStroke = "paper" | "hatch" | "dots" | "none";

export const FRAME_FILLS: ReadonlyArray<FrameFill> = [
  "ink",
  "paper",
  "hatch",
  "dither-25",
  "dither-50",
  "dither-page",
];

export const FRAME_STROKES: ReadonlyArray<FrameStroke> = ["paper", "hatch", "dots", "none"];

const FILL: Record<FrameFill, string> = {
  ink: "var(--ink)",
  paper: "var(--paper)",
  hatch: "var(--hatch)",
  "dither-25": "var(--dither-25)",
  "dither-50": "var(--dither-50)",
  // Fixed to the viewport like the page's: its dots line up with the page.
  "dither-page": "var(--dither-page) fixed",
};

const STROKE: Record<FrameStroke, string> = {
  paper: "var(--paper)",
  hatch: "var(--hatch)",
  dots: "var(--dots-stroke)",
  none: "transparent",
};

type OwnProps<E extends ElementType> = {
  /** Element to render; `div` by default. */
  as?: E;
  /** Local corner radius, in pixels. Undefined: the global radius. */
  radius?: number;
  /**
   * Height of the frame, in --px, when it is fixed: caps the radius so each
   * side keeps a straight pixel and the inner silhouette fits.
   */
  height?: number;
  /** Undefined: ink, or what the CSS of the element sets (--fill). */
  fill?: FrameFill;
  /** Undefined: paper, or what the CSS of the element sets (--stroke). */
  stroke?: FrameStroke;
  /** Paper inside, ink on top. */
  inverted?: boolean;
  /**
   * "In progress": the busy hatch scrolls inside the frame (a layer this
   * component renders). The only way to get it: the `pbusy` class alone
   * draws no hatch.
   */
  busy?: boolean;
  className?: string;
  style?: CSSProperties;
};

export type FrameProps<E extends ElementType = "div"> = OwnProps<E> &
  Omit<ComponentPropsWithRef<E>, keyof OwnProps<E>>;

/**
 * Frame: the primitive under every framed thing of the style. Stepped
 * corners from --r (or a local, capped radius), a one --px stroke, a fill
 * (colour or pattern), none of them handed down to the frames inside. It only sets the `pframe` class and its variables;
 * everything else is passed to the element.
 */
export function Frame<E extends ElementType = "div">({
  as,
  radius,
  height,
  fill,
  stroke,
  inverted,
  busy,
  className,
  style,
  children,
  ...rest
}: FrameProps<E>): ReactElement {
  const Tag: ElementType = as ?? "div";
  const clip = useFrameVars(radius, height, 1);
  return (
    <Tag
      className={cx("pframe", inverted && "pframe-inv", busy && "pbusy", className)}
      aria-busy={busy || undefined}
      style={
        {
          ...clip,
          ...(fill && !inverted ? { "--fill": FILL[fill] } : {}),
          ...(fill === "paper" ? { "--ground": "var(--paper)" } : {}),
          ...(stroke ? { "--stroke": STROKE[stroke] } : {}),
          ...style,
        } as CSSProperties
      }
      {...rest}
    >
      {/* Busy: the running hatch, a layer inside the stroke (global.css,
          "Running patterns"), moved by the compositor. */}
      {busy && <BusyLayer />}
      {children}
    </Tag>
  );
}

/** The running hatch of a busy frame, paused off screen. */
function BusyLayer(): ReactElement {
  const pause = useOffscreenPause<HTMLSpanElement>();
  return <span ref={pause} aria-hidden="true" className="pbusy-layer" />;
}
