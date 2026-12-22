import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArchitectesIcon,
  CoreNexusIcon,
  CyclesIcon,
  DashboardIcon,
  DashboardIconA,
  DashboardIconB,
  DirectivesIcon,
  ImplantsIcon,
  SigilsIcon,
  SparksIcon,
} from "./navIcons";

const meta = {
  title: "Core Nexus/Navigation icons",
  parameters: {
    docs: {
      description: {
        component:
          "The ten navigation icons of Core Nexus, 16 x 16 grids in src/components/icons/nav/*.txt (the Pixel Forge format), drawn by the DS's PixelIcon: at 16 px as in the sidebar, at ×2 (the default, empty states) and ×4, on ink and on paper.",
      },
    },
  },
} satisfies Meta;

export default meta;

const NAV = [
  ["Dashboard", DashboardIcon],
  ["Dashboard A", DashboardIconA],
  ["Dashboard B", DashboardIconB],
  ["Architects", ArchitectesIcon],
  ["Sparks", SparksIcon],
  ["Implants", ImplantsIcon],
  ["Sigils", SigilsIcon],
  ["Directives", DirectivesIcon],
  ["Cycles", CyclesIcon],
  ["Core Nexus", CoreNexusIcon],
] as const;

export const Navigation: StoryObj = {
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
