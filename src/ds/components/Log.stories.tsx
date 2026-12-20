import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment, useEffect, useState } from "react";
import { Badge } from "./Badge";
import { EmptyState } from "./EmptyState";
import { ListRow } from "./ListRow";
import { Log, type LogLine } from "./Log";
import { ProgressBar } from "./ProgressBar";

type SandboxArgs = { value: number; steps: number; radius?: number; label: string };

const meta = {
  title: "8 Log and progress",
  args: { value: 0.4, steps: 20, label: "Compiling" },
  argTypes: {
    value: { control: { type: "range", min: 0, max: 1, step: 0.05 } },
    steps: { control: { type: "range", min: 1, max: 40, step: 1 } },
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Unset: follows the toolbar radius. Capped at 2 by the bar height",
    },
  },
} satisfies Meta<SandboxArgs>;

export default meta;
type Story = StoryObj<SandboxArgs>;

/** Progress bar driven by the controls. */
export const Sandbox: Story = {
  render: ({ value, steps, radius, label }) => (
    <ProgressBar value={value} steps={steps} radius={radius} label={label} />
  ),
};

const SCRIPT: Omit<LogLine, "id">[] = [
  { text: "> compile --architect ferrus" },
  { text: "  · AES-256-GCM decryption ...... OK", tone: "dim" },
  { text: "  · Mother Structure check OK", tone: "dim" },
  { text: " ACCESS GRANTED — WELCOME, FERRUS ", tone: "inv" },
];

type LogArgs = { wave: boolean | number };

function LogDemo({ wave }: LogArgs) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % 16), 250);
    return () => clearInterval(t);
  }, []);
  const progress = Math.min(1, step / 10);
  const lines: LogLine[] = [
    { id: "wait", text: "// Nœud ∞ — waiting for input…", tone: "dim" },
    ...SCRIPT.slice(0, 1).map((l, i) => ({ ...l, id: i })),
    { id: "bar", text: <ProgressBar value={progress} label="Compiling" /> },
    ...(progress >= 1
      ? SCRIPT.slice(1).map((l, i) => ({ ...l, id: i + 1, wave: l.tone === "inv" ? wave : false }))
      : []),
  ];
  return <Log lines={lines} className="max-w-[720px]" />;
}

/** The result line plays the action wave when it appears (`wave` on the line). */
export const LogStream: StoryObj<LogArgs> = {
  name: "Log",
  args: { wave: true },
  argTypes: {
    wave: {
      control: "select",
      options: [true, false, 6, 14, 24, 40],
      description: "Wave of the result line: true (14 ticks), a length in ticks, false none",
    },
  },
  render: (args) => <LogDemo {...args} />,
};

export const Bar: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid grid-cols-[auto_repeat(4,auto)] gap-x-2 gap-y-5 items-center justify-start text-lg">
      <span />
      {["0 %", "1 notch", "50 %", "100 %"].map((h) => (
        <span key={h} className="plabel-sm mx-2">
          {h}
        </span>
      ))}
      {[0, 1, 2, 6].map((r) => (
        <Fragment key={r}>
          <span className="whitespace-nowrap">
            r = {r}
            {r > 2 ? " → 2" : ""}
          </span>
          {[0, 1 / 20, 0.5, 1].map((v) => (
            <ProgressBar key={v} value={v} radius={r} className="w-40" />
          ))}
        </Fragment>
      ))}
    </div>
  ),
};

export const List: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="pframe max-w-[560px]">
      <ListRow label="Ferrus" sub="Master Patternist" onClick={() => {}} active />
      <ListRow
        label="Vulkan"
        sub="Algorithm III"
        onClick={() => {}}
        aside={<Badge variant="connected">active</Badge>}
      />
      <ListRow label="Corax" sub="Algorithm VII" onClick={() => {}} />
    </div>
  ),
};

/**
 * Navigation rows: `asChild` renders the app's link (here a plain <a>, in
 * the app a router <Link to>) with the row's look: real href, middle click,
 * cmd-click, Enter.
 */
export const LinkRows: Story = {
  name: "List of links",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="pframe max-w-[560px]">
      {[
        ["ferrus", "Ferrus", "Master Patternist"],
        ["vulkan", "Vulkan", "Algorithm III"],
        ["corax", "Corax", "Algorithm VII"],
      ].map(([id, name, sub], i) => (
        <ListRow key={id} label={name ?? ""} sub={sub} active={i === 0} asChild>
          {/* biome-ignore lint/a11y/useAnchorContent: ListRow puts the label inside */}
          <a href={`#architect-${id}`} />
        </ListRow>
      ))}
    </div>
  ),
};

export const Empty: Story = {
  parameters: { controls: { disable: true } },
  render: () => <EmptyState label="No Spark registered." />,
};
