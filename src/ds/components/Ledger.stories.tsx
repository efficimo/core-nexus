import type { Meta, StoryObj } from "@storybook/react-vite";
import { Ledger } from "./Ledger";
import { Inverted } from "./primitives/Inverted";
import { Tag } from "./Tag";

const meta = {
  title: "Design System/Ledger",
  component: Ledger,
  args: {
    entries: [
      { label: "Designation", value: "Merge Kraken" },
      { label: "Rank", value: <Tag variant="outline">Primordial heresy</Tag> },
      { label: "Last sighting", value: "Brèche de Corruption" },
      { label: "Containment", value: "73 %" },
      { label: "Algorithm assigned", value: "Third Algorithm" },
      { label: "Hits taken", value: "1 024" },
    ],
  },
} satisfies Meta<typeof Ledger>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Labels left, values right, dot leaders on the --px grid between them. */
export const Sheet: Story = {
  render: (args) => (
    <div style={{ maxWidth: 480 }}>
      <Ledger {...args} />
    </div>
  ),
};

/** On a paper surface. */
export const OnPaper: Story = {
  render: (args) => (
    <Inverted className="p-6" style={{ maxWidth: 480 }}>
      <Ledger {...args} />
    </Inverted>
  ),
};
