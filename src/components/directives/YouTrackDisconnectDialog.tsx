import {
  DisconnectDialog,
  type DisconnectDialogProps,
} from "@core-nexus/components/domain/DisconnectDialog";
import type { ReactElement } from "react";

/** Confirms "Disconnect YouTrack". Says what goes, and to keep the JSON first. */
export function YouTrackDisconnectDialog(props: DisconnectDialogProps): ReactElement {
  return (
    <DisconnectDialog title="Disconnect YouTrack?" {...props}>
      <p>
        Everything Core Nexus keeps of this YouTrack connection, for you, is erased: the token, the
        instance URL and the client ID.
      </p>
      <p>
        To reconnect later without typing them again, keep the configuration first (Copy
        configuration or Download) in your vault.
      </p>
    </DisconnectDialog>
  );
}
