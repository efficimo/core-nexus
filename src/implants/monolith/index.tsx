import { Button, Tag, Textarea, ToggleGroup } from "@core-nexus/ds";
import { type ReactElement, useMemo, useState } from "react";
import { CodeTool, CopyButton, Pane } from "../code-kit/CodeTool";
import { describeError, type Indent, jsonStats, parseJson, renderJson } from "./core";

const INDENT_OPTIONS: readonly { value: Indent; label: string }[] = [
  { value: "2", label: "2 spaces" },
  { value: "4", label: "4 spaces" },
  { value: "tab", label: "Tab" },
  { value: "min", label: "Minify" },
];

const SAMPLE = '{"name":"Core Nexus","implants":["json","jwt"],"local":true,"depth":{"max":3}}';

/** JSON implant: formats, minifies and validates as you type, with the error's line and column. */
export default function JsonTool({ initial = "" }: { initial?: string }): ReactElement {
  const [text, setText] = useState(initial);
  const [indent, setIndent] = useState<Indent>("2");
  const [sort, setSort] = useState(false);

  const parsed = useMemo(() => (text.trim() ? parseJson(text) : null), [text]);
  const output = useMemo(
    () => (parsed?.ok ? renderJson(parsed.value, indent, sort) : ""),
    [parsed, indent, sort],
  );
  const stats = parsed?.ok ? jsonStats(parsed.value, text) : null;

  return (
    <CodeTool
      title="Monolith · JSON"
      intro="Format, minify and validate JSON."
      status={parsed ? (parsed.ok ? "ok" : "error") : undefined}
    >
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup
          label="Indentation"
          value={indent}
          onChange={setIndent}
          options={INDENT_OPTIONS}
        />
        <Button
          size="sm"
          selected={sort}
          onClick={() => setSort(!sort)}
          title="Sort object keys, at every depth"
        >
          Sort keys
        </Button>
      </div>
      <div className="grid gap-4 @[48rem]:grid-cols-2">
        <Pane
          label="Input"
          error={parsed && !parsed.ok ? describeError(parsed.error) : undefined}
          actions={
            <Button size="sm" onClick={() => setText(text ? "" : SAMPLE)}>
              {text ? "Clear" : "Sample"}
            </Button>
          }
        >
          <Textarea
            mono
            resize="vertical"
            rows={16}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste JSON here"
          />
        </Pane>
        <Pane label="Output" actions={<CopyButton text={output} />}>
          <Textarea
            mono
            readOnly
            resize="vertical"
            rows={16}
            value={output}
            placeholder="The formatted JSON"
          />
        </Pane>
      </div>
      {stats && (
        <div className="flex flex-wrap gap-2">
          <Tag status="ok">Valid</Tag>
          <Tag variant="outline">Root: {stats.kind}</Tag>
          <Tag variant="outline">{stats.keys} keys</Tag>
          <Tag variant="outline">Depth {stats.depth}</Tag>
          <Tag variant="outline">{stats.bytes} bytes</Tag>
        </div>
      )}
    </CodeTool>
  );
}
