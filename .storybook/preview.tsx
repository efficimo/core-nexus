import "../src/ds/styles.css";
import type { Decorator, Preview } from "@storybook/react-vite";
import { HATCH_TYPES, type HatchType, loadFonts, PixelStyleProvider } from "../src/ds";

void loadFonts();

/**
 * The style settings (radius, hatch) are only exposed here, in the toolbar:
 * the application itself keeps the default token values.
 */
const withPixelStyle: Decorator = (Story, { globals }) => {
  // "Cursor: system" swaps the pixel cursor tokens for the system keywords.
  document.documentElement.classList.toggle("cursor-system", globals.cursor === "system");
  return (
    <PixelStyleProvider
      style={{
        r: Number(globals.r),
        n: Number(globals.hatchN),
        w: Number(globals.hatchW),
        type: globals.hatchType as HatchType,
      }}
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
      toolbar: { title: "Spacing", icon: "grid", items: range(2, 8, (v) => `1 / ${v}`) },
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
  },
  initialGlobals: { r: "2", hatchN: "3", hatchW: "1", hatchType: "diag", cursor: "pixel" },
};

export default preview;
