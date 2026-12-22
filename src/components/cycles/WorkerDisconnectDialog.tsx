import {
  DisconnectDialog,
  type DisconnectDialogProps,
} from "@core-nexus/components/domain/DisconnectDialog";
import type { ReactElement } from "react";

/** Confirms the disconnection of the absences worker. */
export function WorkerDisconnectDialog(props: DisconnectDialogProps): ReactElement {
  return (
    <DisconnectDialog title="Disconnect the absences?" {...props}>
      <p>
        Everything Core Nexus keeps of this worker connection, for you, is erased: its URL, the
        access token and the admin token.
      </p>
      <p>To reconnect later, copy them again from the team's Vault.</p>
    </DisconnectDialog>
  );
}
