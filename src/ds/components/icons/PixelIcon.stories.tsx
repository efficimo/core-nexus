import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArchitectesIcon,
  CoreNexusIcon,
  DashboardIcon,
  DashboardIconA,
  DashboardIconB,
  DirectivesIcon,
  ImplantsIcon,
  SigilsIcon,
  SparksIcon,
} from "./navIcons";
import { PixelIcon } from "./PixelIcon";
import { EYE, EYE_OFF, type PixelIconDef, pixelIcon } from "./pixelIcon";

/** The 24 x 24 duck, redrawn by hand (logos/duck-24.txt). */
const DUCK_24 = pixelIcon([
  ".......######...........",
  ".....##......##.........",
  "....#...#.#....#........",
  "....#..#....#..#........",
  "....#....#.....#........",
  "####.....##.#..#........",
  "#.......#......#........",
  ".#........#....#.....###",
  "..###.........#.....#..#",
  ".....#........#...##...#",
  ".....#.........###.....#",
  "....#..................#",
  "...#...................#",
  "..#....................#",
  "..#....................#",
  ".#.....................#",
  ".#.....................#",
  ".#.....................#",
  ".#....................#.",
  ".#....................#.",
  "..#...................#.",
  "..#..................#..",
  "...##..............##...",
  ".....##############.....",
]);

/** A 16 x 16 sample: a frame crossed by its two diagonals. */
const CROSSED_16 = pixelIcon(
  Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) =>
      x === 0 || y === 0 || x === 15 || y === 15 || x === y || x === 15 - y ? "#" : ".",
    ).join(""),
  ),
);

const DEFS: Record<string, PixelIconDef> = {
  "duck 24": DUCK_24,
  "crossed 16": CROSSED_16,
  eye: pixelIcon(EYE),
  "eye off": pixelIcon(EYE_OFF),
};

const meta = {
  title: "Design System/Pixel icon",
  component: PixelIcon,
  args: { def: DUCK_24, scale: 4 },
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
          "Strict pixel art from a text grid: the lit cells of each row are merged into rectangles, drawn with crisp edges in `currentColor` on a transparent background. Scaled by whole factors only.",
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
          <PixelIcon def={DUCK_24} scale={s} />
          <figcaption className="plabel-xs">×{s}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const Contrast: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex gap-6">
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

const NAV = [
  ["Dashboard", DashboardIcon],
  ["Dashboard A", DashboardIconA],
  ["Dashboard B", DashboardIconB],
  ["Architects", ArchitectesIcon],
  ["Sparks", SparksIcon],
  ["Implants", ImplantsIcon],
  ["Sigils", SigilsIcon],
  ["Directives", DirectivesIcon],
  ["Core Nexus", CoreNexusIcon],
] as const;

export const Navigation: Story = {
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        story:
          "The nine navigation icons, 16 x 16 grids: at 16 px as in the sidebar, at ×2 (the default, empty states) and ×4, on ink and on paper.",
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-6">
      {[1, 2, 4].map((cell) => (
        <div key={cell} className="flex flex-wrap items-end gap-6">
          {NAV.map(([name, Icon]) => (
            <figure key={name} className="flex flex-col items-start gap-2">
              <Icon cell={cell} label={name} />
              {cell === 1 && <figcaption className="plabel-xs">{name}</figcaption>}
            </figure>
          ))}
        </div>
      ))}
      <div className="pinv flex flex-wrap items-end gap-6 p-4">
        {NAV.map(([name, Icon]) => (
          <Icon key={name} cell={2} label={name} />
        ))}
      </div>
    </div>
  ),
};
