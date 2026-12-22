import type { Meta, StoryObj } from "@storybook/react-vite";
import JsonTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Monolith",
  component: JsonTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The JSON formatter and validator, as the implant route shows it. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof JsonTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Formatted: Story = {
  args: { initial: '{"name":"Core Nexus","implants":["json","jwt"],"local":true}' },
};

/** Numbers keep their digits; a repeated key is kept and reported. */
export const RepeatedKeys: Story = {
  args: { initial: '{"id":12345678901234567890,"price":1.0,"id":2}' },
};

export const Invalid: Story = { args: { initial: '{\n  "a": 1,\n  "b" 2\n}' } };
