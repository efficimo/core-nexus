import type { Meta, StoryObj } from "@storybook/react-vite";
import { RarityBadge } from "./RarityBadge";

const meta = {
  title: "Core Nexus/Domain/Sigil rarity",
  component: RarityBadge,
  args: { rarity: "epic" },
  argTypes: {
    rarity: { control: "inline-radio", options: ["common", "rare", "epic", "legendary"] },
  },
} satisfies Meta<typeof RarityBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

/** By increasing density: outline only, 25 % dither, 50 % dither, solid. */
export const All: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex gap-4 items-center flex-wrap">
      {(["common", "rare", "epic", "legendary"] as const).map((r) => (
        <RarityBadge key={r} rarity={r} />
      ))}
    </div>
  ),
};
