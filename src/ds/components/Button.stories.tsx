import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./Button";

const meta = {
  title: "2 Button",
  component: Button,
  args: { children: "Compile", variant: "primary", size: "md", disabled: false, wave: true },
  argTypes: {
    wave: {
      control: "select",
      options: [true, false, 6, 14, 24, 40],
      description: "Action wave on click: true (14 ticks), a length in ticks, false none",
    },
    variant: { control: "inline-radio", options: ["primary", "go", "default", "danger", "ghost"] },
    size: { control: "inline-radio", options: ["md", "sm"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

const VARIANTS = [
  ["primary", "Primary"],
  ["default", "Secondary"],
  ["danger", "Purge"],
  ["ghost", "✕ Clear"],
] as const;

export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-6 items-start">
      {VARIANTS.map(([variant, label]) => (
        <div key={variant} className="flex gap-6 items-center">
          <Button variant={variant}>{label}</Button>
          <Button variant={variant} disabled>
            Disabled
          </Button>
        </div>
      ))}
    </div>
  ),
};

/**
 * Disabled ("not now": dotted stroke, ink fill, label in a 50 % dither)
 * against locked ("blocked by a right or a condition": the hatch, label on
 * ink — large buttons only). On ink and on paper.
 */
export const DisabledAndLocked: Story = {
  name: "Disabled and locked",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-0">
      {(["bg-ink", "bg-paper"] as const).map((bg) => (
        <div key={bg} className={`${bg} flex flex-col gap-6 p-8`}>
          <div className="flex flex-wrap gap-6 items-center">
            {VARIANTS.map(([variant, label]) => (
              <Button key={variant} variant={variant} disabled>
                {label}
              </Button>
            ))}
            {VARIANTS.map(([variant, label]) => (
              <Button key={variant} variant={variant} size="sm" disabled>
                {label}
              </Button>
            ))}
          </div>
          <div className="flex gap-6 items-center">
            <Button locked>Deploy — Grand Architect only</Button>
            <Button variant="default" locked>
              Sealed
            </Button>
          </div>
        </div>
      ))}
    </div>
  ),
};

/** Level 2b: same button, compact. */
export const Compact: Story = {
  name: "2b Compact",
  render: () => (
    <div className="flex gap-4 items-center">
      {VARIANTS.map(([variant, label]) => (
        <Button key={variant} variant={variant} size="sm">
          {label}
        </Button>
      ))}
      <Button size="sm" disabled>
        −
      </Button>
      <Button size="sm">+</Button>
    </div>
  ),
};
