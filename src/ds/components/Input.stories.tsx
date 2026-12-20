import type { Meta, StoryObj } from "@storybook/react-vite";
import { type FormEvent, useState } from "react";
import { Button } from "./Button";
import { Field } from "./Field";
import { IconButton } from "./IconButton";
import { Input } from "./Input";
import { EyeIcon, EyeOffIcon } from "./icons/EyeIcon";
import { TEXT_EFFECTS } from "./TypeText";

const meta = {
  title: "3 Input",
  component: Input,
  args: {
    placeholder: "architect handle",
    disabled: false,
    readOnly: false,
    prompt: true,
    promptGap: 2,
    promptBlink: false,
    placeholderEffect: "none",
    placeholderGlitch: { encode: "glitch", timing: "human", loop: true },
  },
  argTypes: {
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
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Unset: follows the toolbar radius",
    },
    prompt: {
      control: "select",
      options: [true, false, "$", "#", "::", "λ", "~/"],
      description: 'true: ">" · a string: that string · false: none · undefined: ">"',
    },
    promptGap: { control: { type: "range", min: 0, max: 8, step: 1 }, description: "In --px" },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-5 max-w-[480px]">
      <Input placeholder="idle: no caret until focused" />
      <Input defaultValue="typed text" />
      <Input type="password" defaultValue="secret" />
      <Input placeholder="no prompt" prompt={false} />
      <Input placeholder="custom prompt, blinking" prompt="$" promptBlink />
      <Input placeholder="disabled: no caret" disabled />
      <Input defaultValue="disabled with a value" disabled />
      <Input defaultValue="read-only: no caret" readOnly />
    </div>
  ),
};

function LabeledDemo() {
  const [who, setWho] = useState("");
  const [shake, setShake] = useState(0);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!who.trim()) setShake((n) => n + 1);
  };
  return (
    <form onSubmit={submit} className="max-w-[720px]">
      <Field
        label="Username"
        htmlFor="who"
        error={shake ? "Username required" : undefined}
        action={
          <Button variant="solid" type="submit">
            Compile
          </Button>
        }
      >
        <Input
          id="who"
          value={who}
          onChange={(e) => setWho(e.target.value)}
          placeholder="architect handle"
          invalid={shake > 0}
          shakeKey={shake}
          maxLength={32}
        />
      </Field>
    </form>
  );
}

/** Level 4: label + input + action. Submitting empty shakes the input. */
export const LabeledInput: Story = {
  name: "4 Labeled input",
  render: () => <LabeledDemo />,
};

/**
 * Password with the pixel eye (`revealable`): an IconButton, aria-pressed and
 * aria-controls, disabled with the input. Below, the two icons at x8.
 */
export const PasswordReveal: Story = {
  name: "Password reveal",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-6 w-[520px]">
      <Field label="Password">
        <Input type="password" revealable placeholder="password" defaultValue="hunter2" />
      </Field>
      <Field label="Disabled">
        <Input type="password" revealable placeholder="password" disabled />
      </Field>
      <div className="flex items-end gap-10">
        <EyeIcon cell={8} />
        <EyeOffIcon cell={8} />
        <IconButton aria-label="Show">
          <EyeIcon />
        </IconButton>
        <IconButton aria-label="Disabled" disabled>
          <EyeIcon />
        </IconButton>
      </div>
    </div>
  ),
};
