import {
  type ComponentType,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
} from "react";
import { applyCursors } from "./cursors";
import {
  applyPixelStyle,
  clipVars,
  type FrameVar,
  fitRadius,
  normalize,
  PHOSPHORS,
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

/**
 * Props of a loader (Loader.tsx): what every loader, the default one or an
 * application's, is given. The wrapper (<Loader />) carries the role and
 * the accessible name; a loader only draws.
 */
export type LoaderProps = {
  /** What is loading, read by screen readers; default "Loading". */
  label: string;
  /** Size, in --px (the side of the drawing). */
  size: number;
};

/** The whole style: the pixel engine settings and the component defaults. */
export type PixelTheme = PixelStyle & {
  rule: RuleStyle;
  /** The loader drawn by <Loader /> (and DataGrid, DataList…); unset: the default ring. */
  loader?: ComponentType<LoaderProps>;
};

const PixelStyleContext = createContext<PixelTheme>({ ...PIXEL_DEFAULTS, rule: RULE_DEFAULTS });

type Props = {
  style?: Partial<PixelStyle>;
  rule?: Partial<RuleStyle>;
  /** The application's loader, for every <Loader /> below. */
  loader?: ComponentType<LoaderProps>;
  children: ReactNode;
};

/**
 * The one "global token, local override" mechanism. The provider normalizes
 * the settings, sets the CSS variables on the root (for the CSS: --r,
 * --root-clip-*, --hatch…) and hands the same values to the components, which
 * read them with `usePixelStyle()` while rendering, never from the DOM. A
 * component prop left `undefined` takes the value from here.
 */
export function PixelStyleProvider({
  style,
  rule,
  loader: loaderProp,
  children,
}: Props): ReactElement {
  // A nested provider keeps the loader of the one above, unless it sets its own.
  const parent = useContext(PixelStyleContext);
  const loader = loaderProp ?? parent.loader;
  const { r, n, w, type, waveHatch, waveStyle, waveStarStep, waveStarStagger, phosphor } =
    normalize(style ?? {});
  const variant = rule?.variant ?? RULE_DEFAULTS.variant;
  const thickness = rule?.thickness ?? RULE_DEFAULTS.thickness;
  const gap = rule?.gap ?? RULE_DEFAULTS.gap;
  const dash = rule?.dash ?? RULE_DEFAULTS.dash;
  const theme = useMemo<PixelTheme>(
    () => ({
      r,
      n,
      w,
      type,
      waveHatch,
      waveStyle,
      waveStarStep,
      waveStarStagger,
      phosphor,
      rule: { variant, thickness, gap, dash },
      loader,
    }),
    [
      r,
      n,
      w,
      type,
      waveHatch,
      waveStyle,
      waveStarStep,
      waveStarStagger,
      phosphor,
      variant,
      thickness,
      gap,
      dash,
      loader,
    ],
  );
  useLayoutEffect(() => {
    applyPixelStyle({
      r,
      n,
      w,
      type,
      waveHatch,
      waveStyle,
      waveStarStep,
      waveStarStagger,
      phosphor,
    });
    applyCursors(PHOSPHORS[phosphor]);
  }, [r, n, w, type, waveHatch, waveStyle, waveStarStep, waveStarStagger, phosphor]);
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
 * silhouette (.pframe, global.css). Otherwise the local or capped silhouette.
 */
export function useFrameVars(
  radius: number | undefined,
  height?: number,
  inset = 0,
): Partial<Record<FrameVar, string>> {
  const { r: global } = usePixelStyle();
  if (radius === undefined && height === undefined) return {};
  const r = height === undefined ? (radius ?? global) : fitRadius(radius, height, inset, global);
  return clipVars(r);
}
