import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmptyState } from "./EmptyState";
import { SparksIcon } from "./icons";
import { Panel } from "./Panel";
import { SectionTitle } from "./SectionTitle";

const meta = {
  title: "7 Panel",
  component: Panel,
  args: { title: "Identification", variant: "default", children: "Panel content." },
  argTypes: {
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Unset: follows the toolbar radius",
    },
    variant: {
      control: "inline-radio",
      options: ["default", "accent", "success", "error", "warn", "disabled", "locked"],
    },
  },
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-8">
      {(["default", "accent", "success", "error", "warn", "disabled", "locked"] as const).map(
        (v) => (
          <Panel key={v} variant={v} title={`Panel ${v}`}>
            <p className="text-[18px]">The World is Code. The Warp is Debug.</p>
          </Panel>
        ),
      )}
    </div>
  ),
};

export const SectionHeading: Story = {
  name: "Section title",
  render: () => (
    <div className="flex flex-col gap-6">
      <SectionTitle>Access terminal</SectionTitle>
      <Panel>
        <p className="text-[18px]">A section title precedes a panel.</p>
      </Panel>
    </div>
  ),
};

/** Empty section: one frame, the whole panel in the page dither, icon and label centred. */
export const Empty: Story = {
  name: "Empty section",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid grid-cols-2 gap-8 w-[900px]">
      <Panel title="Sparks" flush empty={{ label: "No Spark yet.", icon: <SparksIcon /> }} />
      <EmptyState label="Spark not found." icon={<SparksIcon />} />
    </div>
  ),
};
