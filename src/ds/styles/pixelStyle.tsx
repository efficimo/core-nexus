import {
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
} from "react";
import {
  applyPixelStyle,
  clipVars,
  fitRadius,
  normalize,
  PIXEL_DEFAULTS,
  type PixelStyle,
} from "./pixel";

export type RuleVariant = "solid" | "dots" | "dash" | "double" | "hatch" | "dither";
export const RULE_VARIANTS: ReadonlyArray<RuleVariant> = [
  "solid",
  "dots",
  "dash",
  "double",
  "hatch",
  "dither",
];

/** Default look of <Rule />, overridden by its props. Lengths in --px. */
export type RuleStyle = { variant: RuleVariant; thickness: number; gap: number; dash: number };
export const RULE_DEFAULTS: RuleStyle = { variant: "dots", thickness: 1, gap: 1, dash: 3 };

/** The whole style: the pixel engine settings and the component defaults. */
export type PixelTheme = PixelStyle & { rule: RuleStyle };

const PixelStyleContext = createContext<PixelTheme>({ ...PIXEL_DEFAULTS, rule: RULE_DEFAULTS });

type Props = {
  style?: Partial<PixelStyle>;
  rule?: Partial<RuleStyle>;
  children: ReactNode;
};

/**
 * The one "global token, local override" mechanism. The provider normalizes
 * the settings, sets the CSS variables on the root (for the CSS: --r,
 * --clip-*, --hatch…) and hands the same values to the components, which
 * read them with `usePixelStyle()` while rendering, never from the DOM. A
 * component prop left `undefined` takes the value from here.
 */
export function PixelStyleProvider({ style, rule, children }: Props): ReactElement {
  const { r, n, w, type } = normalize(style ?? {});
  const variant = rule?.variant ?? RULE_DEFAULTS.variant;
  const thickness = rule?.thickness ?? RULE_DEFAULTS.thickness;
  const gap = rule?.gap ?? RULE_DEFAULTS.gap;
  const dash = rule?.dash ?? RULE_DEFAULTS.dash;
  const theme = useMemo<PixelTheme>(
    () => ({ r, n, w, type, rule: { variant, thickness, gap, dash } }),
    [r, n, w, type, variant, thickness, gap, dash],
  );
  useLayoutEffect(() => {
    applyPixelStyle({ r, n, w, type });
  }, [r, n, w, type]);
  return <PixelStyleContext.Provider value={theme}>{children}</PixelStyleContext.Provider>;
}

/** The current style, for rendering. */
export function usePixelStyle(): PixelTheme {
  return useContext(PixelStyleContext);
}

/**
 * Radius actually drawn: `radius` (undefined = the global one), capped by
 * the height of the element in --px (see `fitRadius`).
 */
export function usePixelRadius(radius: number | undefined, height: number, inset = 0): number {
  const { r } = usePixelStyle();
  return fitRadius(radius, height, inset, r);
}

/**
 * Clip variables of a frame, for `style`: none when the frame simply follows
 * the global radius (no `radius`, no `height` cap): it inherits the root's
 * --clip-*. Otherwise the local or capped silhouette.
 */
export function useFrameVars(
  radius: number | undefined,
  height?: number,
  inset = 0,
): Partial<Record<"--clip-out" | "--clip-in", string>> {
  const { r: global } = usePixelStyle();
  if (radius === undefined && height === undefined) return {};
  const r = height === undefined ? (radius ?? global) : fitRadius(radius, height, inset, global);
  return clipVars(r);
}
