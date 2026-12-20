import {
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from "react";
import { applyPixelStyle, PHOSPHORS } from "../../styles/pixel";
import { usePixelStyle } from "../../styles/pixelStyle";

type Props = {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/**
 * A zone "on paper": ink and paper swapped, in the current phosphor (white:
 * black on white; amber: black on amber; paper: cream on dark). The tokens,
 * the dithers and the hatch tiles are set again on the zone
 * (applyPixelStyle with explicit colours, `data-phosphor`), so every
 * component inside draws itself inverted, waves and cursors included.
 * Unlike `pinv`, which only paints a paper ground under ink text.
 */
export function Inverted({ children, className, style }: Props): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const theme = usePixelStyle();
  useLayoutEffect(() => {
    const colors = PHOSPHORS[theme.phosphor];
    if (ref.current) {
      applyPixelStyle(theme, ref.current, { ink: colors.paper, paper: colors.ink });
    }
  }, [theme]);
  return (
    <div
      ref={ref}
      className={className}
      style={{ background: "var(--ink)", color: "var(--paper)", ...style }}
    >
      {children}
    </div>
  );
}
