import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment } from "react";
import { RULE_DEFAULTS } from "../styles/pixelStyle";
import {
  RULE_ORIENTATIONS,
  RULE_VARIANTS,
  Rule,
  type RuleOrientation,
  type RuleVariant,
} from "./Rule";
import { SectionTitle } from "./SectionTitle";

type Args = {
  variant: RuleVariant;
  orientation: RuleOrientation;
  thickness: number;
  gap: number;
  dash: number;
  caps: boolean;
  animate: boolean;
};

const VARIANTS = RULE_VARIANTS;

const meta = {
  title: "Design System/Rule",
  args: {
    ...RULE_DEFAULTS,
    orientation: "horizontal",
    caps: false,
    animate: false,
  },
  argTypes: {
    variant: { control: "inline-radio", options: VARIANTS },
    orientation: { control: "inline-radio", options: RULE_ORIENTATIONS },
    thickness: { control: { type: "range", min: 1, max: 8, step: 1 }, description: "In --px" },
    gap: { control: { type: "range", min: 1, max: 8, step: 1 }, description: "In --px" },
    dash: { control: { type: "range", min: 1, max: 12, step: 1 }, description: "In --px" },
    caps: { description: "Stepped ends, following --r (capped by the thickness)" },
    animate: { description: "The pattern runs: one --px every --rule-ticks ticks" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The one line of the style: section titles, list separators, edges of the layout bands. Defaults from the `--rule-*` tokens, overridden by props. Whole --px everywhere, whole pattern periods: no seam.",
      },
    },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Sandbox: Story = {
  render: (args) =>
    args.orientation === "horizontal" ? (
      <div className="w-[560px]">
        <Rule {...args} />
      </div>
    ) : (
      <div className="flex h-64">
        <Rule {...args} />
      </div>
    ),
};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid grid-cols-[auto_480px_auto] gap-x-8 gap-y-6 items-center">
      {VARIANTS.map((v) => (
        <Fragment key={v}>
          <span className="plabel-sm">{v}</span>
          <div className="flex flex-col gap-4">
            <Rule variant={v} />
            <Rule variant={v} thickness={2} caps />
            <Rule variant={v} thickness={4} gap={2} caps animate />
          </div>
          <div className="flex gap-4 h-24">
            <Rule variant={v} orientation="vertical" />
            <Rule variant={v} orientation="vertical" thickness={3} caps />
          </div>
        </Fragment>
      ))}
      <div className="col-span-3 flex flex-col gap-6 pt-4">
        <SectionTitle>Default section title</SectionTitle>
        <SectionTitle rule={{ variant: "dash", thickness: 2, gap: 2 }}>Dashed rule</SectionTitle>
        <SectionTitle rule={{ variant: "hatch", thickness: 3, caps: true, animate: true }}>
          Hatch, running
        </SectionTitle>
      </div>
    </div>
  ),
};
