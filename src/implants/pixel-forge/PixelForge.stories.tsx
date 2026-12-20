import type { Meta, StoryObj } from "@storybook/react-vite";
import PixelForge from "./index";

const meta = {
  title: "Core Nexus/Implants/Pixel Forge",
  component: PixelForge,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The pixel icon forge, as the implant route shows it. The draft is kept in localStorage (`core-nexus:pixel-forge:draft`): clear it to start again from the 80 duck.",
      },
    },
  },
} satisfies Meta<typeof PixelForge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Forge: Story = {};
