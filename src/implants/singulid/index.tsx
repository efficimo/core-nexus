import { Button, Field, Input, Ledger, Stepper, Tag, Textarea, ToggleGroup } from "@core-nexus/ds";
import { type ReactElement, useState } from "react";
import { CodeTool, CopyButton, Pane } from "../code-kit/CodeTool";
import { generate, inspectUuid, styleUuid, type Version } from "./core";

const VERSION_OPTIONS: readonly { value: Version; label: string; title: string }[] = [
  { value: "v4", label: "v4", title: "Random" },
  {
    value: "v7",
    label: "v7",
    title: "Time-ordered: Unix ms first, sorts by creation (database keys)",
  },
];

/** UUID implant: generates v4 and v7 UUIDs in batches, and reads any UUID's version and time. */
export default function UuidTool(): ReactElement {
  const [version, setVersion] = useState<Version>("v4");
  const [count, setCount] = useState(5);
  const [upper, setUpper] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [braces, setBraces] = useState(false);
  const [batch, setBatch] = useState(() => generate("v4", 5, Date.now()));
  const [probe, setProbe] = useState("");

  const regenerate = (v = version, n = count) => setBatch(generate(v, n, Date.now()));
  const output = batch.map((u) => styleUuid(u, { upper, hyphens, braces })).join("\n");
  const inspected = probe.trim() ? inspectUuid(probe) : null;

  return (
    <CodeTool
      title="Singulid · UUID"
      intro="Generate UUIDs v4 (random) and v7 (time-ordered), and inspect one."
    >
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup
          label="Version"
          value={version}
          onChange={(v) => {
            setVersion(v);
            regenerate(v);
          }}
          options={VERSION_OPTIONS}
        />
        <Stepper
          label="Count"
          value={count}
          min={1}
          max={100}
          onChange={(n) => {
            setCount(n);
            regenerate(version, n);
          }}
        />
        <Button size="sm" selected={upper} onClick={() => setUpper(!upper)}>
          Uppercase
        </Button>
        <Button size="sm" selected={hyphens} onClick={() => setHyphens(!hyphens)}>
          Hyphens
        </Button>
        <Button size="sm" selected={braces} onClick={() => setBraces(!braces)}>
          {"{Braces}"}
        </Button>
      </div>
      <Pane
        label={`${batch.length} × UUID ${version}`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" onClick={() => regenerate()}>
              Generate
            </Button>
            <CopyButton text={output} label="Copy all" />
          </div>
        }
      >
        <Textarea
          mono
          readOnly
          resize="vertical"
          rows={Math.min(12, Math.max(3, batch.length))}
          value={output}
        />
      </Pane>
      <Field
        label="Inspect a UUID"
        error={inspected && !inspected.ok ? inspected.error : undefined}
      >
        <Input
          value={probe}
          onChange={(e) => setProbe(e.target.value)}
          spellCheck={false}
          placeholder="Any spelling: braces, urn:uuid:, no hyphens…"
        />
      </Field>
      {inspected?.ok && (
        <>
          {inspected.special && <Tag variant="outline">{inspected.special} UUID</Tag>}
          <Ledger
            entries={[
              { label: "Canonical", value: inspected.canonical },
              { label: "Version", value: String(inspected.version) },
              { label: "Variant", value: inspected.variant },
              ...(inspected.time
                ? [{ label: "Created", value: inspected.time.toISOString() }]
                : []),
            ]}
          />
        </>
      )}
    </CodeTool>
  );
}
