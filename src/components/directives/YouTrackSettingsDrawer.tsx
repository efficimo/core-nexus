import { Button, Drawer, Ledger } from "@core-nexus/ds";
import { exportConfig, type InstanceConfig } from "@core-nexus/integrations/youtrack";
import { type ReactElement, type ReactNode, useState } from "react";

const FILE = "core-nexus-youtrack.json";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The connection's configuration (no secret in it). */
  instance?: InstanceConfig;
  onReconnect?: () => void;
  /** Asks to confirm the disconnection. */
  onDisconnect?: () => void;
};

function Section({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="plabel-sm">{title}</h3>
      {children}
    </section>
  );
}

/**
 * The YouTrack connection, its actions in one place: the instance, its
 * configuration to keep (copy, download: no secret in it), reconnect,
 * disconnect. Reconnect and Disconnect close the drawer for their dialog.
 */
export function YouTrackSettingsDrawer({
  open,
  onOpenChange,
  instance,
  onReconnect,
  onDisconnect,
}: Props): ReactElement {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!instance) return;
    await navigator.clipboard.writeText(exportConfig(instance));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    if (!instance) return;
    const href = URL.createObjectURL(
      new Blob([exportConfig(instance)], { type: "application/json" }),
    );
    const a = Object.assign(document.createElement("a"), { href, download: FILE });
    a.click();
    URL.revokeObjectURL(href);
  };
  const then = (action?: () => void) => () => {
    onOpenChange(false);
    action?.();
  };
  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="right" size={120}>
      <Drawer.Title closable>YouTrack settings</Drawer.Title>
      <Drawer.Body>
        <div className="flex flex-col gap-6">
          {instance && (
            <Section title="Instance">
              <Ledger
                entries={[
                  { label: "URL", value: instance.youtrackUrl.replace(/^https?:\/\//, "") },
                  { label: "Client ID", value: instance.clientId },
                  ...(instance.hubUrl
                    ? [{ label: "Hub", value: instance.hubUrl.replace(/^https?:\/\//, "") }]
                    : []),
                ]}
              />
            </Section>
          )}
          {instance && (
            <Section title="Configuration">
              <p className="text-[15px] opacity-80">
                To connect again elsewhere without typing it: keep it in your vault. No secret in
                it.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button size="sm" onClick={copy}>
                  {copied ? "Copied" : "Copy configuration"}
                </Button>
                <Button size="sm" onClick={download}>
                  Download
                </Button>
              </div>
            </Section>
          )}
          <Section title="Connection">
            <p className="text-[15px] opacity-80">
              Reconnect: sign in to YouTrack again, the form filled in. Disconnect: forget the token
              and the configuration on this machine.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="sm" onClick={then(onReconnect)}>
                Reconnect
              </Button>
              <Button size="sm" danger onClick={then(onDisconnect)}>
                Disconnect YouTrack
              </Button>
            </div>
          </Section>
        </div>
      </Drawer.Body>
    </Drawer>
  );
}
