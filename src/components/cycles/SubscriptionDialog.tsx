import { errorMessage } from "@core-nexus/components/domain/errorMessage";
import { Button, Dialog, Field, Input } from "@core-nexus/ds";
import { type FormEvent, type ReactElement, useEffect, useState } from "react";

/** What the link subscribes to, said in words, and the calendar's name to start from. */
export type SubscriptionDraft = { summary: string; defaultName: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: SubscriptionDraft | null;
  /** Copies the link with this calendar name; rejects when it cannot. */
  onCopy: (name: string) => Promise<void>;
};

/**
 * Before copying the subscription link: what it holds, and the name the
 * calendar app shows for it (X-WR-CALNAME, 100 characters at most). The
 * link itself is never shown: it carries the token.
 */
export function SubscriptionDialog({ open, onOpenChange, draft, onCopy }: Props): ReactElement {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(draft?.defaultName ?? "");
    setError(null);
  }, [open, draft]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    onCopy(name.trim() || (draft?.defaultName ?? "Absences PayFit"))
      .then(() => onOpenChange(false))
      .catch((err: unknown) => setError(errorMessage(err)))
      .finally(() => setBusy(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} width={140}>
      <Dialog.Title>Subscribe in a calendar</Dialog.Title>
      <Dialog.Body>
        <form id="cycles-subscription" noValidate onSubmit={submit} className="flex flex-col gap-4">
          {draft && <p className="text-[16px]">{draft.summary}</p>}
          <Field label="Calendar name" htmlFor="cycles-subscription-name">
            <Input
              id="cycles-subscription-name"
              autoComplete="off"
              maxLength={100}
              placeholder={draft?.defaultName}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <p className="text-[14px] opacity-70">
            Paste the link in your calendar app (Google: Other calendars, From URL). It holds the
            token: never share it outside the team.
          </p>
          {error && (
            <p role="alert" className="pband text-[16px]">
              {error}
            </p>
          )}
        </form>
      </Dialog.Body>
      <Dialog.Actions>
        <Dialog.Close>Cancel</Dialog.Close>
        <Button type="submit" form="cycles-subscription" busy={busy}>
          Copy the link
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}
