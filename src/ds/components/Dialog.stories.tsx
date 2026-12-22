import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "./Button";
import { DIALOG_TONES, Dialog, type DialogTone } from "./Dialog";
import { Ledger } from "./Ledger";
import { Inverted } from "./primitives/Inverted";

type Args = { tone: DialogTone; dismissible: boolean; radius: number };

const meta = {
  title: "Design System/Dialog",
  args: { tone: "default", dismissible: true, radius: 2 },
  argTypes: {
    tone: { control: "inline-radio", options: DIALOG_TONES },
    dismissible: { description: "Escape and a click on the backdrop close it" },
    radius: { control: { type: "range", min: 0, max: 6, step: 1 } },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Demo({ tone, dismissible, radius }: Args) {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState("—");
  const danger = tone === "danger";
  return (
    <div className="flex flex-col items-start gap-4">
      <Button onClick={() => setOpen(true)}>{danger ? "Purge the sector" : "Open the file"}</Button>
      <p className="plabel-sm">Last answer: {log}</p>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        tone={tone}
        dismissible={dismissible}
        radius={radius}
      >
        <Dialog.Title>{danger ? "Purge Haute-Stack?" : "NullKrab #0001"}</Dialog.Title>
        <Dialog.Body>
          {danger ? (
            <p>
              Every process of the sector will be terminated. The Bugs go with them, and so do the
              citizens. This cannot be undone.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <p>Its pincers close on the void, and the void closes on you.</p>
              <Ledger
                entries={[
                  { label: "Threat", value: "High" },
                  { label: "Sector", value: "Haute-Stack" },
                  { label: "Signal", value: "37 %" },
                ]}
              />
            </div>
          )}
        </Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close onClick={() => setLog("cancel")}>Cancel</Dialog.Close>
          <Button
            onClick={() => {
              setLog(danger ? "purge" : "deploy");
              setOpen(false);
            }}
          >
            {danger ? "Purge" : "Deploy an Algorithm"}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </div>
  );
}

/**
 * A modal window on the native <dialog>: focus kept inside, Escape, focus
 * back to the button that opened it. Cathode-ray switch-on, dither fade out.
 */
export const Default: Story = { render: (args) => <Demo {...args} /> };

/** Destructive confirmation: inverted title, alertdialog, first focus on Cancel. */
export const Danger: Story = { args: { tone: "danger" }, render: (args) => <Demo {...args} /> };

/**
 * A window that only shows: Dialog.Title `closable`, a cross closes it. No
 * "Close" button, which would read as an action on what it shows.
 */
export const Closable: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4">
        <Button onClick={() => setOpen(true)}>Open the file</Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <Dialog.Title closable>NullKrab #0001</Dialog.Title>
          <Dialog.Body>
            <Ledger
              entries={[
                { label: "Threat", value: "High" },
                { label: "Sector", value: "Haute-Stack" },
              ]}
            />
          </Dialog.Body>
        </Dialog>
      </div>
    );
  },
};

/** On a paper surface. */
export const OnPaper: Story = {
  render: (args) => (
    <Inverted className="p-6">
      <Demo {...args} />
    </Inverted>
  ),
};
