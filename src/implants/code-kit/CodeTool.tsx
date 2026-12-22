import { Button, Field, Panel, Tag, Textarea } from "@core-nexus/ds";
import { type ReactElement, type ReactNode, useEffect, useRef, useState } from "react";

type Props = {
  title: string;
  /** One line under the title: what the tool does. */
  intro: ReactNode;
  status?: "ok" | "warn" | "error";
  children: ReactNode;
};

/**
 * The frame shared by the code tool implants: one panel, a line on what it
 * does, and the promise that makes them worth having over a public site:
 * everything is computed in this tab, nothing pasted is sent nor stored.
 */
export function CodeTool({ title, intro, status, children }: Props): ReactElement {
  return (
    // A container: the tools lay their input and output side by side from
    // 48rem of their own width (the app sidebar counts), stacked below.
    <div className="@container p-4">
      <Panel title={title} status={status}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[18px] leading-snug">{intro}</p>
            <Tag variant="outline" dot>
              Local only
            </Tag>
          </div>
          {children}
          <p className="text-[16px] leading-snug opacity-70">
            Computed in your browser: nothing you paste leaves this tab, nor is it kept.
          </p>
        </div>
      </Panel>
    </div>
  );
}

/**
 * A labelled text area with its buttons below it. A Field's own `action`
 * sits beside the control and stretches to a textarea's height: under a
 * multi-line box the buttons stay button-sized.
 */
export function Pane({
  label,
  error,
  actions,
  children,
}: {
  label: string;
  error?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Field label={label} error={error}>
        {children}
      </Field>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Two columns (an input and its output) from 48rem of the tool's width, stacked below. */
export function Columns({ children }: { children: ReactNode }): ReactElement {
  return <div className="grid gap-4 @[48rem]:grid-cols-2">{children}</div>;
}

/** A computed text: read-only, with its copy button, after the tool's own `actions`. */
export function OutputPane({
  label,
  value,
  rows,
  placeholder,
  actions,
  copyLabel,
}: {
  label: string;
  value: string;
  rows: number;
  placeholder?: string;
  actions?: ReactNode;
  copyLabel?: string;
}): ReactElement {
  return (
    <Pane
      label={label}
      actions={
        <>
          {actions}
          <CopyButton text={value} label={copyLabel} />
        </>
      }
    >
      <Textarea
        mono
        readOnly
        resize="vertical"
        rows={rows}
        value={value}
        placeholder={placeholder}
      />
    </Pane>
  );
}

export type ValueRow = { key: string; label: ReactNode; value: string };

/**
 * Results that each get copied on their own (digests, date readings, case
 * variants): the label and its copy button on one line, the value below in
 * the mono font, wrapped anywhere (a SHA-512 has no spaces).
 */
export function ValueList({ rows }: { rows: readonly ValueRow[] }): ReactElement {
  return (
    <div className="flex flex-col gap-3">
      {rows.map((r) => (
        <div key={r.key} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-mono text-[18px] opacity-80">
              {r.label}
            </span>
            <CopyButton text={r.value} />
          </div>
          <code className="whitespace-pre-wrap break-all font-mono text-[18px] leading-tight">
            {r.value || "—"}
          </code>
        </div>
      ))}
    </div>
  );
}

/** Copies `text` and says so on the button for a moment. Disabled when there is nothing. */
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}): ReactElement {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Button
      size="sm"
      disabled={!text}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : label}
    </Button>
  );
}
