import { Button, Field, Input, Select, Tag, ToggleGroup } from "@core-nexus/ds";
import { type ReactElement, useEffect, useMemo, useState } from "react";
import { CodeTool, ValueList } from "../code-kit/CodeTool";
import { errorOf } from "../code-kit/result";
import { describeInstant, parseInstant, UNIT_LABEL, type Unit } from "./core";

type UnitChoice = "auto" | Unit;

const UNIT_OPTIONS: readonly { value: UnitChoice; label: string }[] = [
  { value: "auto", label: "Auto" },
  // Spelled out: the buttons are set in capitals, where "µs" would read "ΜS".
  { value: "s", label: "Seconds" },
  { value: "ms", label: "Millis" },
  { value: "µs", label: "Micros" },
  { value: "ns", label: "Nanos" },
];

const ZONES = [
  "UTC",
  "Europe/Paris",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Australia/Sydney",
];

/** Timestamp implant: Unix epoch in any unit ↔ ISO 8601, in a chosen zone, and relative to now. */
export default function TimestampTool({ initial = "" }: { initial?: string }): ReactElement {
  const own = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [text, setText] = useState(initial);
  const [unit, setUnit] = useState<UnitChoice>("auto");
  const [zone, setZone] = useState(own);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const zones = useMemo(() => [...new Set([own, ...ZONES])], [own]);
  // Read again at each tick: "now" follows the clock, and so does the relative reading.
  const result = text.trim() ? parseInstant(text, now, unit === "auto" ? undefined : unit) : null;
  const rows = result?.ok ? describeInstant(result.value.ms, now, zone) : [];

  return (
    <CodeTool
      title="Node ∞ · Timestamp"
      intro="Convert a Unix timestamp (s, ms, µs, ns) or a date text, in any time zone."
      status={result && !result.ok ? "error" : undefined}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Tag variant="outline">Now: {Math.floor(now / 1000)}</Tag>
        <Button size="sm" onClick={() => setText(String(Math.floor(Date.now() / 1000)))}>
          Current time
        </Button>
        <Button size="sm" onClick={() => setText("now")} title="Follows the clock">
          Live now
        </Button>
      </div>
      <div className="grid gap-4 @[48rem]:grid-cols-[minmax(0,1fr)_auto]">
        <Field label="Timestamp or date" error={errorOf(result)}>
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            placeholder="1709283600, 2024-03-01T10:00:00+01:00, now…"
            suffix={
              result?.ok ? <Tag variant="outline">{UNIT_LABEL[result.value.read]}</Tag> : undefined
            }
          />
        </Field>
        <Field label="Time zone">
          <Select
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            options={zones.map((z) => ({ value: z, label: z }))}
          />
        </Field>
      </div>
      <Field label="Unit of a number">
        <ToggleGroup
          label="Unit of a number"
          value={unit}
          onChange={setUnit}
          options={UNIT_OPTIONS}
        />
      </Field>
      {rows.length > 0 && (
        <ValueList rows={rows.map((r) => ({ key: r.label, label: r.label, value: r.value }))} />
      )}
    </CodeTool>
  );
}
