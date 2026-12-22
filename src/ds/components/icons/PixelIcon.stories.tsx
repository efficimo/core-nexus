import type { Meta, StoryObj } from "@storybook/react-vite";
import { ICONS } from "./icons";
import { PixelIcon } from "./PixelIcon";

// Every icon of the design system (assets/icons/*.txt), by name.
const DEFS = ICONS;

const meta = {
  title: "Design System/Pixel icon",
  component: PixelIcon,
  args: { def: ICONS.warning, scale: 4 },
  argTypes: {
    def: {
      control: "select",
      options: Object.keys(DEFS),
      mapping: DEFS,
      description: "`{ w, h, rows }`: one string per row, `#` lit, `.` off",
    },
    scale: {
      control: { type: "range", min: 1, max: 10, step: 1 },
      description: "Integer factor: the icon is w x scale by h x scale pixels",
    },
    label: { control: "text", description: "Accessible name; unset, the icon is decorative" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Strict pixel art from a `.txt` grid (assets/icons, the Pixel Forge format, compiled at build time by the `?pixel` import): the lit cells of each row are merged into rectangles of one path, drawn with crisp edges in `currentColor` on a transparent background. Scaled by whole factors only.",
      },
    },
  },
} satisfies Meta<typeof PixelIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

export const Scales: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex gap-8 items-end">
      {[1, 2, 3, 4, 6].map((s) => (
        <figure key={s} className="flex flex-col gap-2 items-start">
          <PixelIcon def={ICONS.warning} scale={s} />
          <figcaption className="plabel-xs">×{s}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Contrast: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-wrap gap-6">
      {Object.entries(DEFS).map(([name, def]) => (
        <div key={name} className="flex">
          <div className="p-4">
            <PixelIcon def={def} scale={3} label={name} />
          </div>
          <div className="p-4 pinv">
            <PixelIcon def={def} scale={3} label={name} />
          </div>
        </div>
      ))}
    </div>
  ),
};
