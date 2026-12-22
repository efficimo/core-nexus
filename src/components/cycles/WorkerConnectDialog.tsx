import { Button, Dialog, Field, Input, Tabs, Textarea } from "@core-nexus/ds";
import {
  exportWorkerConfig,
  parseWorkerConfig,
  parseWorkerConfigJson,
  type WorkerConfig,
  type WorkerConfigIssue,
} from "@core-nexus/integrations/payfit";
import { type FormEvent, type ReactElement, useEffect, useState } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The worker's URL last used: prefills the form. The token is never prefilled. */
  workerUrl: string | null;
  /** Checking the token against the worker. */
  busy?: boolean;
  /** Why the last attempt failed (token refused, worker unreachable…). */
  error?: string | null;
  onSubmit: (config: WorkerConfig) => void;
  /** The mode shown first; default the form. */
  defaultMode?: "form" | "json";
};

const URL_PLACEHOLDER = "https://…workers.dev";
const JSON_PLACEHOLDER = exportWorkerConfig({
  workerUrl: "https://payfit-ics-filter.example.workers.dev",
  token: "…",
});

function issuesAt(issues: WorkerConfigIssue[], path: string): string | undefined {
  const found = issues.filter((i) => i.path === path).map((i) => i.message);
  return found.length ? found.join(" ") : undefined;
}

/**
 * Connect the absences worker: its URL, its access token and, to change the
 * teams, its admin token, by a form or by the JSON kept in the Vault
 * ({ version: 1, workerUrl, token, adminToken? }), both
 * checked by the same schema. They are checked against the worker before
 * they are kept, sealed by the user's key, like the YouTrack connection.
 */
export function WorkerConnectDialog({
  open,
  onOpenChange,
  workerUrl: initialUrl,
  busy,
  error,
  onSubmit,
  defaultMode = "form",
}: Props): ReactElement {
  const [mode, setMode] = useState<string>(defaultMode);
  const [workerUrl, setUrl] = useState(initialUrl ?? "");
  const [token, setToken] = useState("");
  const [adminToken, setAdminToken] = useState("");
  const [json, setJson] = useState("");
  const [issues, setIssues] = useState<WorkerConfigIssue[]>([]);
  const [tries, setTries] = useState(0);

  // Each opening starts from the URL last used; the secret, never kept here, is typed again.
  useEffect(() => {
    if (!open) return;
    setUrl(initialUrl ?? "");
    setToken("");
    setAdminToken("");
    setJson("");
    setIssues([]);
  }, [open, initialUrl]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const r =
      mode === "json"
        ? parseWorkerConfigJson(json)
        : parseWorkerConfig({ workerUrl, token, adminToken });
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
      <Dialog.Title>Connect the absences</Dialog.Title>
      <Dialog.Body>
        <form id="cycles-connect" noValidate onSubmit={submit} className="flex flex-col gap-4">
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
                  label="Worker URL"
                  htmlFor="cycles-url"
                  error={issuesAt(formIssues, "workerUrl")}
                >
                  <Input
                    id="cycles-url"
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    placeholder={URL_PLACEHOLDER}
                    value={workerUrl}
                    onChange={(e) => setUrl(e.target.value)}
                    invalid={!!issuesAt(formIssues, "workerUrl")}
                    shakeKey={tries}
                  />
                </Field>
                <Field
                  label="Access token"
                  htmlFor="cycles-token"
                  error={issuesAt(formIssues, "token")}
                >
                  <Input
                    id="cycles-token"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    invalid={!!issuesAt(formIssues, "token")}
                    shakeKey={tries}
                  />
                </Field>
                <Field
                  label="Admin token (optional, to change the teams)"
                  htmlFor="cycles-admin-token"
                  error={issuesAt(formIssues, "adminToken")}
                >
                  <Input
                    id="cycles-admin-token"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={adminToken}
                    onChange={(e) => setAdminToken(e.target.value)}
                    invalid={!!issuesAt(formIssues, "adminToken")}
                    shakeKey={tries}
                  />
                </Field>
              </div>
            </Tabs.Panel>
            <Tabs.Panel value="json">
              <div className="flex flex-col gap-3 pt-4">
                <Field
                  label="Configuration (JSON, from the Vault)"
                  htmlFor="cycles-json"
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
                    id="cycles-json"
                    mono
                    rows={5}
                    spellCheck={false}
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
            Both are in the team's Vault. They stay on this machine, encrypted by your key.
          </p>
        </form>
      </Dialog.Body>
      <Dialog.Actions>
        <Dialog.Close>Cancel</Dialog.Close>
        <Button type="submit" form="cycles-connect" busy={busy}>
          Connect
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}
