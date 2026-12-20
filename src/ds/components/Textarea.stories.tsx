import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Field } from "./Field";
import { TEXTAREA_RESIZES, Textarea } from "./Textarea";
import { TEXT_EFFECTS } from "./TypeText";

const meta = {
  title: "Design System/Textarea",
  component: Textarea,
  args: {
    placeholder: '{ "shapes": [...] }',
    rows: 4,
    resize: "none",
    mono: false,
    disabled: false,
    readOnly: false,
    placeholderEffect: "none",
    placeholderGlitch: { encode: "glitch", timing: "human", loop: true },
  },
  argTypes: {
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Unset: follows the toolbar radius",
    },
    rows: { control: { type: "range", min: 1, max: 12, step: 1 } },
    resize: { control: "inline-radio", options: TEXTAREA_RESIZES },
    placeholderEffect: {
      control: "inline-radio",
      options: TEXT_EFFECTS,
      description: "Effect of the placeholder while empty; plain text on focus",
    },
    placeholderGlitch: {
      control: "object",
      description: "encode, timing, preserve, seed, lines, resolve, loop",
      if: { arg: "placeholderEffect", eq: "glitch" },
    },
  },
  decorators: [(Story) => <div className="w-[520px]">{Story()}</div>],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

const JSON_SAMPLE = `{
  "shapes": [
    { "type": "line", "pts": ["V0", "V3"] }
  ]
}`;

/** Empty, filled, mono, invalid (in a Field), read-only and disabled. */
export const States: Story = {
  parameters: { controls: { disable: true } },
  render: () => <StatesDemo />,
};

function StatesDemo() {
  const [value, setValue] = useState("Compile the session, then report.");
  const [shake, setShake] = useState(0);
  return (
    <div className="flex flex-col gap-8">
      <Field label="Empty">
        <Textarea placeholder="Write the directive…" rows={3} />
      </Field>
      <Field label="Filled · resize vertical">
        <Textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={3}
          resize="vertical"
        />
      </Field>
      <Field label="Mono · JSON">
        <Textarea mono defaultValue={JSON_SAMPLE} rows={5} />
      </Field>
      <Field label="Invalid" error="Invalid JSON: unexpected token at 12">
        <Textarea
          mono
          defaultValue={'{ "shapes": [ }'}
          rows={2}
          invalid
          shakeKey={shake}
          onFocus={() => setShake((n) => n + 1)}
        />
      </Field>
      <Field label="Read-only">
        <Textarea readOnly defaultValue="Signed by the Grand Architect." rows={2} />
      </Field>
      <Field label="Disabled">
        <Textarea disabled placeholder="Vault locked" rows={2} />
      </Field>
    </div>
  );
}

/** The placeholder compiles itself while the field is empty. */
export const PlaceholderGlitch: Story = {
  name: "Placeholder effect",
  args: {
    mono: true,
    placeholderEffect: "glitch",
    placeholderGlitch: { encode: "scrambled", timing: "nervous", loop: true },
  },
};
