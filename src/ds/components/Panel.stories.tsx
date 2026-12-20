import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmptyState } from "./EmptyState";
import { EyeOffIcon } from "./icons";
import { Panel } from "./Panel";
import { SectionTitle } from "./SectionTitle";
import { STATUSES } from "./status";

const meta = {
  title: "Design System/Panel",
  component: Panel,
  args: {
    title: "Identification",
    children: "Panel content.",
    highlighted: false,
    disabled: false,
    locked: false,
    busy: false,
    grow: false,
    flush: false,
  },
  argTypes: {
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Unset: follows the toolbar radius",
    },
    status: { control: "inline-radio", options: [undefined, ...STATUSES] },
    busy: { description: "Scrolling hatch; aria-busy + aria-disabled" },
    grow: { description: "Stretches as a column, the body takes the height" },
  },
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-8">
      {(
        [
          ["Default", {}],
          ["Highlighted", { highlighted: true }],
          ...STATUSES.map((status) => [`Status ${status}`, { status }] as const),
          ["Disabled", { disabled: true }],
          ["Locked", { locked: true }],
          ["Error and locked", { status: "error", locked: true }],
          ["Busy", { busy: true }],
        ] as const
      ).map(([name, props]) => (
        <Panel key={name} title={name} {...props}>
          <p className="text-[18px]">The World is Code. The Warp is Debug.</p>
        </Panel>
      ))}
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
      <Panel title="Sparks" flush empty={{ label: "No Spark yet.", icon: <EyeOffIcon /> }} />
      <EmptyState label="Spark not found." icon={<EyeOffIcon />} />
    </div>
  ),
};
