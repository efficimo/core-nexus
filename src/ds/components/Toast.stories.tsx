import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { TOAST_PLACEMENTS, type ToastPlacement, ToastRegion, useToast } from "./Toast";
import { TEXT_EFFECTS, type TextEffect } from "./TypeText";

type Args = { placement: ToastPlacement; effect: TextEffect };

const meta = {
  title: "Design System/Toast",
  args: { placement: "bottom-right", effect: "none" },
  argTypes: {
    placement: { control: "inline-radio", options: TOAST_PLACEMENTS },
    effect: { control: "inline-radio", options: TEXT_EFFECTS },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Buttons() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-4">
      <Button
        onClick={() => toast({ title: "Algorithm deployed", body: "Haute-Stack is holding." })}
      >
        Neutral
      </Button>
      <Button
        onClick={() =>
          toast({ tone: "success", title: "Bug contained", body: "NullKrab #0001 is compiled." })
        }
      >
        Success
      </Button>
      <Button
        onClick={() =>
          toast({
            tone: "error",
            title: "Breach on Ligne Zéro",
            body: "The Merge Kraken broke through.",
            action: { label: "Send the Algorithm", onClick: () => {} },
          })
        }
      >
        Error with action
      </Button>
      <Button
        onClick={() => {
          for (let i = 1; i <= 6; i++) toast({ title: `Sighting ${i} of 6`, duration: 40 });
        }}
      >
        Queue of six
      </Button>
    </div>
  );
}

/**
 * Three tones, an action, a queue (three at a time). Hover or focus a
 * toast: its countdown (the one --px line at the bottom) pauses. An error
 * stays until dismissed.
 */
export const Tones: Story = {
  render: ({ placement, effect }) => (
    <>
      <Buttons />
      <ToastRegion placement={placement} effect={effect} />
    </>
  ),
};

/** The text compiles in (glitch effect). */
export const Glitch: Story = {
  args: { effect: "glitch" },
  render: ({ placement, effect }) => {
    const { toast } = useToast();
    useEffect(() => {
      toast({ title: "Signal recovered", body: "The Heisen Sovereign blinked.", duration: null });
    }, [toast]);
    return (
      <>
        <Buttons />
        <ToastRegion placement={placement} effect={effect} />
      </>
    );
  },
};

/**
 * Over a modal window: the toasts move into it, above its backdrop, where
 * they can be dismissed; they stay when it closes.
 */
export const OverADialog: Story = {
  render: ({ placement, effect }) => (
    <>
      <Dialog defaultOpen>
        <Dialog.Title closable>Dispatch</Dialog.Title>
        <Dialog.Body>
          <Buttons />
        </Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Actions>
      </Dialog>
      <ToastRegion placement={placement} effect={effect} />
    </>
  ),
};
