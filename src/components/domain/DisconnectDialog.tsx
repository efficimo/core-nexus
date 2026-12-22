import { Button, Dialog } from "@core-nexus/ds";
import type { ReactElement, ReactNode } from "react";

export type DisconnectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

/**
 * Confirms a disconnection: a destructive action (tone danger: the focus on
 * Cancel). The children say what is erased, and what reconnecting takes.
 */
export function DisconnectDialog({
  title,
  open,
  onOpenChange,
  onConfirm,
  children,
}: DisconnectDialogProps & { title: string; children: ReactNode }): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} tone="danger">
      <Dialog.Title>{title}</Dialog.Title>
      <Dialog.Body>
        <div className="flex flex-col gap-3">{children}</div>
      </Dialog.Body>
      <Dialog.Actions>
        <Dialog.Close>Cancel</Dialog.Close>
        <Button danger onClick={onConfirm}>
          Disconnect
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}
