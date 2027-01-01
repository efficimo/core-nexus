import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArchitectCard } from "./ArchitectCard";
import { MemberSheet } from "./MemberSheet";
import { SquadsPage } from "./SquadsPage";
import { SQUADS } from "./squads";
import type { Member, Squad } from "./types";

const squad = SQUADS[0]!;
const first = squad.members[0]!;

// Invented Architects, without a portrait.
const invented = (id: string, name: string, title: string): Member => ({
  ...first,
  id,
  name,
  title,
  portrait: undefined,
});

const SECOND: Squad = {
  id: "haute-stack",
  name: "Escouade Haute-Stack",
  motto: "Le Core tient. Les Bugs tombent.",
  mission: "Une escouade inventée, pour voir la page en porter plusieurs.",
  members: [
    invented("ada-kernel", "Ada Kernel", "La Patterniste"),
    invented("bran-vertex", "Bran Vertex", "Le Bâtisseur"),
  ],
};

const meta = {
  title: "Core Nexus/Squads",
  component: SquadsPage,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The public page of the squads (/squads/): one section per squad, one card per member, and the sheet of each. The portraits are 1-bit masks written by scripts/gen-portraits.mjs.",
      },
    },
  },
  args: { squads: SQUADS },
} satisfies Meta<typeof SquadsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Page: Story = {};

/** Two squads: links to each section; members without a portrait. */
export const SeveralSquads: Story = { args: { squads: [...SQUADS, SECOND] } };

export const Sheet: Story = { render: () => <MemberSheet squad={squad} member={first} /> };

/** Under 600 px: the bust and the name plate alone. */
export const CompactCard: Story = {
  render: () => (
    <div className="w-[360px]">
      <ArchitectCard member={first} />
    </div>
  ),
};
