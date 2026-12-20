import { AppLoader } from "../src/components/brand/DuckLoader";
import "../src/ds/styles.css";
import type { Decorator, Preview } from "@storybook/react-vite";
import {
  HATCH_TYPES,
  type HatchType,
  loadFonts,
  type Phosphor,
  PixelStyleProvider,
  WAVE_STYLES,
  type WaveStyle,
} from "../src/ds";

void loadFonts();

/**
 * The style settings (radius, hatch) are only exposed here, in the toolbar:
 * the application itself keeps the default token values.
 */
const withPixelStyle: Decorator = (Story, { globals, title }) => {
  // "Cursor: system" swaps the pixel cursor tokens for the system keywords.
  document.documentElement.classList.toggle("cursor-system", globals.cursor === "system");
  return (
    <PixelStyleProvider
      style={{
        r: Number(globals.r),
        n: Number(globals.hatchN),
        w: Number(globals.hatchW),
        type: globals.hatchType as HatchType,
        waveHatch: globals.waveHatch as HatchType,
        waveStyle: globals.waveStyle as WaveStyle,
        waveStarStep: Number(globals.waveStarStep),
        waveStarStagger: globals.waveStarStagger !== "off",
        phosphor: globals.phosphor as Phosphor,
      }}
      // The app's stories draw its loader (the duck), as the app does.
      loader={title.startsWith("Core Nexus/") ? AppLoader : undefined}
    >
      <Story />
    </PixelStyleProvider>
  );
};

const range = (lo: number, hi: number, label: (v: number) => string) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => ({ value: String(lo + i), title: label(lo + i) }));

const preview: Preview = {
  decorators: [withPixelStyle],
  parameters: {
    layout: "padded",
    backgrounds: { disabled: true },
    controls: { expanded: true },
  },
  globalTypes: {
    cursor: {
      description: "Cursors: the pixel set, or the system ones to compare",
      toolbar: {
        title: "Cursor",
        icon: "pointerdefault",
        items: [
          { value: "pixel", title: "Cursor: pixel" },
          { value: "system", title: "Cursor: system" },
        ],
        dynamicTitle: true,
      },
    },
    r: {
      description: "Radius: pixel steps at the corners",
      toolbar: { title: "Radius", icon: "circlehollow", items: range(0, 6, (v) => `r = ${v}`) },
    },
    hatchN: {
      description: "Hatch: one line every n pixels",
      toolbar: { title: "Spacing", icon: "grid", items: range(2, 12, (v) => `1 / ${v}`) },
    },
    hatchW: {
      description: "Hatch: line thickness, in pixels",
      toolbar: { title: "Thickness", icon: "component", items: range(1, 4, (v) => `${v} px`) },
    },
    hatchType: {
      description: "Hatch: type",
      toolbar: {
        title: "Type",
        icon: "lock",
        items: Object.entries(HATCH_TYPES).map(([value, glyph]) => ({
          value,
          title: `${glyph} ${value}`,
        })),
      },
    },
    waveStyle: {
      description: "Wave: the click wave, a line of stars or the hatched band",
      toolbar: {
        title: "Wave",
        icon: "star",
        items: WAVE_STYLES.map((value) => ({ value, title: `Wave: ${value}` })),
        dynamicTitle: true,
      },
    },
    waveStarStep: {
      description: "Star wave: distance between two stars, in pixels",
      toolbar: {
        title: "Star step",
        icon: "starhollow",
        items: [6, 8, 10, 12, 16, 20, 24].map((v) => ({ value: String(v), title: `Stars every ${v} px` })),
      },
    },
    phosphor: {
      description: "Phosphor: the values of ink and paper (still one bit)",
      toolbar: {
        title: "Phosphor",
        icon: "lightning",
        items: [
          { value: "white", title: "Phosphor: white" },
          { value: "green", title: "Phosphor: green (P1)" },
          { value: "amber", title: "Phosphor: amber (P3)" },
          { value: "paper", title: "Phosphor: paper" },
        ],
      },
    },
    waveStarStagger: {
      description: "Star wave: each star two frames ahead of the previous one, or all in phase",
      toolbar: {
        title: "Star stagger",
        icon: "transfer",
        items: [
          { value: "on", title: "Stars: staggered" },
          { value: "off", title: "Stars: in phase" },
        ],
      },
    },
    waveHatch: {
      description: "Wave hatch: type of the hatched band of the click wave",
      toolbar: {
        title: "Wave hatch",
        icon: "lightning",
        items: Object.entries(HATCH_TYPES).map(([value, glyph]) => ({
          value,
          title: `Wave ${glyph} ${value}`,
        })),
      },
    },
  },
  initialGlobals: {
    r: "2",
    hatchN: "6",
    hatchW: "1",
    hatchType: "diag",
    waveHatch: "dash",
    waveStyle: "stars",
    waveStarStep: "12",
    waveStarStagger: "on",
    phosphor: "white",
    cursor: "pixel",
  },
};

export default preview;
