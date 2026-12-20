import type { Meta, StoryObj } from "@storybook/react-vite";
import { DUCK_LOADER_VARIANTS, DuckLoader } from "./DuckLoader";

const meta = {
  title: "Core Nexus/Duck loader",
  component: DuckLoader,
  args: { variant: "brain", scale: 2, speed: 1, activity: 0.6, label: "Loading…" },
  argTypes: {
    variant: { control: "inline-radio", options: DUCK_LOADER_VARIANTS },
    scale: {
      control: { type: "range", min: 1, max: 6, step: 1 },
      description: "Integer factor: the duck is 46 x scale pixels",
    },
    speed: { control: { type: "range", min: 0.25, max: 3, step: 0.25 } },
    activity: {
      control: { type: "range", min: 0, max: 1, step: 0.05 },
      description: "Share of brain cells that blink (at most 80 % ever do)",
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The outline stays still; each of the 66 brain cells blinks on its own seeded rhythm, in hard steps. With `prefers-reduced-motion` the brain stays fully lit.",
      },
    },
  },
} satisfies Meta<typeof DuckLoader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex gap-10 items-end">
      {[1, 2, 3, 4].map((s) => (
        <DuckLoader key={s} scale={s} />
      ))}
      <DuckLoader variant="glitch" scale={2} label="Error" />
    </div>
  ),
};
