import { Button, Dialog, Field, Input, Tabs, Textarea } from "@core-nexus/ds";
import {
  type ConfigIssue,
  exportConfig,
  type InstanceConfig,
  parseConfigForm,
  parseConfigJson,
} from "@core-nexus/integrations/youtrack";
import { type FormEvent, type ReactElement, useEffect, useState } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The instance last used: prefills both modes. */
  initial: InstanceConfig | null;
  /** Checking the instance, about to leave for Hub. */
  busy?: boolean;
  /** Why the last attempt failed (instance unreachable, CORS…). */
  error?: string | null;
  onSubmit: (config: InstanceConfig) => void;
  /** The mode shown first; default the form. */
  defaultMode?: "form" | "json";
};

const PLACEHOLDER = "https://youtrack.example.com";

const CLIENT_PLACEHOLDER = "core-nexus";
const JSON_PLACEHOLDER = exportConfig({ youtrackUrl: PLACEHOLDER, clientId: CLIENT_PLACEHOLDER });

/** The last configuration, else nothing: the placeholders show the format. */
function template(initial: InstanceConfig | null): string {
  return initial ? exportConfig(initial) : "";
}

function issuesAt(issues: ConfigIssue[], path: string): string | undefined {
  const found = issues.filter((i) => i.path === path).map((i) => i.message);
  return found.length ? found.join(" ") : undefined;
}

/**
 * Connect YouTrack: which instance, by a form (URL, client id) or by a
 * pasted JSON ({ version: 1, youtrackUrl, clientId, hubUrl? }),
 * both checked by the same schema. Configuration only: a JSON with a token
 * or a secret is refused.
 */
export function ConnectDialog({
  open,
  onOpenChange,
  initial,
  busy,
  error,
  onSubmit,
  defaultMode = "form",
}: Props): ReactElement {
  const [mode, setMode] = useState<string>(defaultMode);
  const [youtrackUrl, setUrl] = useState(initial?.youtrackUrl ?? "");
  const [clientId, setClientId] = useState(initial?.clientId ?? "");
  const [json, setJson] = useState(() => template(initial));
  const [issues, setIssues] = useState<ConfigIssue[]>([]);
  const [tries, setTries] = useState(0);

  // Each opening starts from the instance last used.
  useEffect(() => {
    if (!open) return;
    setUrl(initial?.youtrackUrl ?? "");
    setClientId(initial?.clientId ?? "");
    setJson(template(initial));
    setIssues([]);
  }, [open, initial]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const r = mode === "json" ? parseConfigJson(json) : parseConfigForm({ youtrackUrl, clientId });
    if (!r.ok) {
      setIssues(r.issues);
      setTries((n) => n + 1);
      return;
    }
    setIssues([]);
    onSubmit(r.config);
  };

  const formIssues = mode === "form" ? issues : [];
  const jsonIssues = mode === "json" ? issues : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange} width={150}>
      <Dialog.Title>Connect YouTrack</Dialog.Title>
      <Dialog.Body>
        <form id="youtrack-connect" noValidate onSubmit={submit} className="flex flex-col gap-4">
          <Tabs
            value={mode}
            onValueChange={(v) => {
              setMode(v);
              setIssues([]);
            }}
          >
            <Tabs.List label="Configuration">
              <Tabs.Tab value="form">Form</Tabs.Tab>
              <Tabs.Tab value="json">JSON</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="form">
              <div className="flex flex-col gap-4 pt-4">
                <Field
                  label="YouTrack instance URL"
                  htmlFor="yt-url"
                  error={issuesAt(formIssues, "youtrackUrl")}
                >
                  <Input
                    id="yt-url"
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    placeholder={PLACEHOLDER}
                    value={youtrackUrl}
                    onChange={(e) => setUrl(e.target.value)}
                    invalid={!!issuesAt(formIssues, "youtrackUrl")}
                    shakeKey={tries}
                  />
                </Field>
                <Field
                  label="OAuth client ID"
                  htmlFor="yt-client"
                  error={issuesAt(formIssues, "clientId")}
                >
                  <Input
                    id="yt-client"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={CLIENT_PLACEHOLDER}
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    invalid={!!issuesAt(formIssues, "clientId")}
                    shakeKey={tries}
                  />
                </Field>
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="json">
              <div className="flex flex-col gap-3 pt-4">
                <Field
                  label="Configuration (JSON)"
                  htmlFor="yt-json"
                  error={
                    jsonIssues.length > 0 && (
                      <ul className="flex flex-col gap-1">
                        {jsonIssues.map((i) => (
                          <li key={`${i.path}:${i.message}`}>
                            <code>{i.path || "(root)"}</code>: {i.message}
                          </li>
                        ))}
                      </ul>
                    )
                  }
                >
                  <Textarea
                    id="yt-json"
                    mono
                    rows={7}
                    placeholder={JSON_PLACEHOLDER}
                    resize="vertical"
                    value={json}
                    onChange={(e) => setJson(e.target.value)}
                    invalid={jsonIssues.length > 0}
                    shakeKey={tries}
                  />
                </Field>
              </div>
            </Tabs.Panel>
          </Tabs>
          {error && (
            <p role="alert" className="pband text-[16px]">
              {error}
            </p>
          )}
          <p className="text-[14px] opacity-70">
            Hub may ask you to approve Core Nexus the first time.
          </p>
        </form>
      </Dialog.Body>
      <Dialog.Actions>
        <Dialog.Close>Cancel</Dialog.Close>
        <Button type="submit" form="youtrack-connect" busy={busy}>
          Connect
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}
