import { Button, Dialog } from "@core-nexus/ds";
import type { ReactElement } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The fields met on the board's cards. */
  available: readonly string[];
  /** The fields shown, in this order. */
  value: readonly string[];
  onChange: (fields: string[]) => void;
};

/**
 * The fields shown on this board's cards: one toggle per field (pressed:
 * shown). Kept per board, on this machine.
 */
export function CardFieldsDialog({
  open,
  onOpenChange,
  available,
  value,
  onChange,
}: Props): ReactElement {
  // A field kept from before but absent from the cards today stays offered.
  const names = [...new Set([...value, ...available])];
  const toggle = (name: string) =>
    onChange(value.includes(name) ? value.filter((f) => f !== name) : [...value, name]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Title>Card fields</Dialog.Title>
      <Dialog.Body>
        <div className="flex flex-col gap-3">
          <p>The fields shown on this board's cards, on this machine.</p>
          <div className="flex flex-wrap gap-2">
            {names.map((name) => (
              <Button
                key={name}
                size="sm"
                selected={value.includes(name)}
                onClick={() => toggle(name)}
              >
                {name}
              </Button>
            ))}
          </div>
        </div>
      </Dialog.Body>
      <Dialog.Actions>
        <Dialog.Close>Done</Dialog.Close>
      </Dialog.Actions>
    </Dialog>
  );
}
