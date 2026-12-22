import type { Meta, StoryObj } from "@storybook/react-vite";
import RegexTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Patternist",
  component: RegexTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A JavaScript regex tester: highlighted matches, groups, replacement. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof RegexTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Dates: Story = {
  args: {
    initialPattern: "(?<year>\\d{4})-(\\d{2})-(\\d{2})",
    initialText: "Released 2024-03-01, patched 2024-07-15.\nNext: 2025-01-02.",
  },
};

/** Exponential backtracking: the search is stopped, the page stays usable. */
export const TooCostly: Story = {
  args: { initialPattern: "(a+)+$", initialText: `${"a".repeat(40)}!` },
};

export const InvalidPattern: Story = { args: { initialPattern: "a(b", initialText: "ab" } };
