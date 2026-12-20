import { Button, Dialog } from "@core-nexus/ds";
import type { ReactElement } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

/**
 * Confirms "Disconnect YouTrack": a destructive action (tone danger: the
 * focus on Cancel). Says what goes, and to keep the JSON first.
 */
export function DisconnectDialog({ open, onOpenChange, onConfirm }: Props): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} tone="danger">
      <Dialog.Title>Disconnect YouTrack?</Dialog.Title>
      <Dialog.Body>
        <div className="flex flex-col gap-3">
          <p>
            Everything Core Nexus keeps of this YouTrack connection, for you, is erased: the token,
            the instance URL and the client ID.
          </p>
          <p>
            To reconnect later without typing them again, keep the configuration first (Copy
            configuration or Download) in your vault.
          </p>
        </div>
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
