import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { Field } from "./Field";
import { Input } from "./Input";
import { Panel } from "./Panel";
import { Inverted } from "./primitives/Inverted";
import { Tag } from "./Tag";
import { ToastRegion, toast } from "./Toast";
import type { Tone } from "./tone";

const meta = {
  title: "Design System/Tones",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const SHOWN: Tone[] = ["warning", "error", "danger"];

const TEXT: Record<Tone, { title: string; body: string }> = {
  info: { title: "Patch notes", body: "The Structure Mère compiled overnight." },
  warning: { title: "Latency rising", body: "A Latency Wasp nests in Haute-Stack." },
  error: { title: "Breach on Ligne Zéro", body: "The Merge Kraken broke through." },
  danger: { title: "Purge Haute-Stack?", body: "Every process of the sector will end." },
};

function DialogDemo({ tone }: { tone: Tone }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Dialog {tone}
      </Button>
      <Dialog open={open} onOpenChange={setOpen} tone={tone}>
        <Dialog.Title>{TEXT[tone].title}</Dialog.Title>
        <Dialog.Body>
          <p>{TEXT[tone].body}</p>
        </Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button onClick={() => setOpen(false)}>Confirm</Button>
        </Dialog.Actions>
      </Dialog>
    </>
  );
}

/** Warning, error and danger on every component that takes a tone. */
function Specimen() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="grid grid-cols-3 gap-4">
        {SHOWN.map((t) => (
          <Panel key={t} title={TEXT[t].title} tone={t}>
            {TEXT[t].body}
          </Panel>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {SHOWN.map((t) => (
          <Tag key={t} tone={t}>
            {t}
          </Tag>
        ))}
        <Tag>BOSS</Tag>
      </div>
      <Field label="Designation" error="The designation is required">
        <Input placeholder="NullKrab #0001" />
      </Field>
      <div className="flex flex-wrap gap-3">
        {SHOWN.map((t) => (
          <Button
            key={t}
            size="sm"
            onClick={() => toast({ ...TEXT[t], tone: t, duration: t === "warning" ? 120 : null })}
          >
            Toast {t}
          </Button>
        ))}
        {SHOWN.map((t) => (
          <DialogDemo key={t} tone={t} />
        ))}
      </div>
    </div>
  );
}

/** On ink, then on paper (ink and paper swapped, in the current phosphor). */
export const AllTones: Story = {
  name: "All tones",
  render: () => (
    <>
      <Specimen />
      <Inverted>
        <Specimen />
      </Inverted>
      <ToastRegion />
    </>
  ),
};
