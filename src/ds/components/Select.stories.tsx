import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Field } from "./Field";
import { Select } from "./Select";

const SECTORS = [
  { value: "haute-stack", label: "Haute-Stack" },
  { value: "ligne-zero", label: "Ligne Zéro" },
  { value: "maree-glitch", label: "Marée Glitch" },
  { value: "faille", label: "Faille du Deadlock", disabled: true },
];

const meta = {
  title: "Design System/Select",
  component: Select,
  parameters: {
    docs: {
      description: {
        component:
          "The native <select> in the Input's frame, a pixel chevron on the right. Native for the keyboard, screen readers and mobile; the open list is the platform's, in the phosphor's colours. Focus shows as on the Input, by a caret: the chevron turns into a paper block, the field keeps its ink.",
      },
    },
  },
  args: { options: SECTORS, disabled: false },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {
  render: function Render(args) {
    const [value, setValue] = useState("haute-stack");
    return (
      <div className="flex max-w-[360px] flex-col gap-4">
        <Field label="Sector" htmlFor="sector">
          <Select {...args} id="sector" value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <span className="text-[16px]">Deployed to: {value}</span>
      </div>
    );
  },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "ligne-zero" } };
