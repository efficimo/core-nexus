import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Stepper } from "./Stepper";
import { ToggleGroup } from "./ToggleGroup";

type SandboxArgs = { label: string; value: number; min: number; max: number; step: number };

const meta = {
  title: "Design System/Stepper and segmented control",
  args: { label: "radius", value: 2, min: 0, max: 6, step: 1 },
  argTypes: {
    value: { control: "number" },
    min: { control: "number" },
    max: { control: "number" },
    step: { control: "number" },
  },
} satisfies Meta<SandboxArgs>;

export default meta;
type Story = StoryObj<SandboxArgs>;

function StepperSandbox({ label, value, min, max, step }: SandboxArgs) {
  const [v, setV] = useState(value);
  const decimals = (String(step).split(".")[1] ?? "").length;
  return (
    <Stepper
      label={label}
      value={Math.min(max, Math.max(min, v))}
      min={min}
      max={max}
      step={step}
      onChange={setV}
      display={decimals ? v.toFixed(decimals) : undefined}
    />
  );
}

/** Changing a control resets the value to the "value" argument. */
export const Sandbox: Story = {
  render: (args) => <StepperSandbox key={JSON.stringify(args)} {...args} />,
};

function StepperDemo() {
  const [r, setR] = useState(2);
  const [o, setO] = useState(0.5);
  return (
    <div className="flex flex-col gap-6">
      <Stepper label="radius" value={r} min={0} max={6} onChange={setR} />
      <Stepper label="locked" value={3} min={0} max={6} onChange={() => {}} disabled />
      <Stepper
        label="opacity"
        value={o}
        min={0.1}
        max={1}
        step={0.1}
        onChange={setO}
        display={o.toFixed(1)}
      />
    </div>
  );
}

export const StepperStory: Story = {
  name: "Stepper",
  parameters: { controls: { disable: true } },
  render: () => <StepperDemo />,
};

const TYPES = [
  { value: "diag", label: "╱", title: "Diagonal" },
  { value: "anti", label: "╲", title: "Anti-diagonal" },
  { value: "h", label: "═", title: "Horizontal" },
  { value: "v", label: "║", title: "Vertical" },
  { value: "cross", label: "╳", title: "Cross" },
  { value: "grid", label: "╬", title: "Grid" },
  { value: "dash", label: "┄", title: "Dashes" },
] as const;

function SegDemo() {
  const [t, setT] = useState<(typeof TYPES)[number]["value"]>("diag");
  const [m, setM] = useState<"line" | "polygon" | "circle">("line");
  return (
    <div className="flex flex-col gap-6">
      <ToggleGroup label="Hatch type" options={TYPES} value={t} onChange={setT} />
      <ToggleGroup
        label="Mode"
        options={[
          { value: "line", label: "Line" },
          { value: "polygon", label: "Polygon" },
          { value: "circle", label: "Circle" },
        ]}
        value={m}
        onChange={setM}
      />
      <ToggleGroup
        label="Locked option"
        options={[
          { value: "line", label: "Line" },
          { value: "polygon", label: "Polygon", disabled: true },
          { value: "circle", label: "Circle" },
        ]}
        value={m}
        onChange={setM}
      />
      <ToggleGroup label="Locked group" options={TYPES} value={t} onChange={setT} disabled />
    </div>
  );
}

export const SegmentedControl: Story = {
  name: "Segmented control",
  parameters: { controls: { disable: true } },
  render: () => <SegDemo />,
};

/**
 * Optional setting (was Slider): unset shows "—"; once set, a pixel cross
 * clears it. Disabled locks the three buttons.
 */
export const Clearable: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const [v, setV] = useState<number | undefined>(undefined);
    return (
      <div className="flex flex-col gap-6">
        <Stepper
          label="Stroke opacity"
          min={0.1}
          max={1}
          step={0.1}
          value={v ?? 1}
          onChange={setV}
          onClear={v !== undefined ? () => setV(undefined) : undefined}
          display={v === undefined ? "—" : v.toFixed(1)}
        />
        <Stepper
          label="Locked"
          min={0}
          max={4}
          value={2}
          onChange={() => {}}
          onClear={() => {}}
          disabled
        />
      </div>
    );
  },
};
