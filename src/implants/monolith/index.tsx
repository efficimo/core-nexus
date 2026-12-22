import { Button, Tag, Textarea, ToggleGroup } from "@core-nexus/ds";
import { type ReactElement, useMemo, useState } from "react";
import { CodeTool, Columns, OutputPane, Pane } from "../code-kit/CodeTool";
import { describeDuplicates, type Indent, renderJson } from "../code-kit/json";
import { errorOf } from "../code-kit/result";
import { describeError, jsonStats, parseJson } from "./core";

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
  const rendered = useMemo(
    () => (parsed?.ok ? renderJson(parsed.doc.root, indent, sort) : null),
    [parsed, indent, sort],
  );
  const stats = useMemo(() => (parsed?.ok ? jsonStats(parsed.doc, text) : null), [parsed, text]);
  const duplicates = parsed?.ok ? parsed.doc.duplicates : [];
  const error = parsed && !parsed.ok ? describeError(parsed.error) : errorOf(rendered);

  return (
    <CodeTool
      title="Monolith · JSON"
      intro="Format, minify and validate JSON."
      status={error ? "error" : duplicates.length > 0 ? "warn" : parsed ? "ok" : undefined}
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
      <Columns>
        <Pane
          label="Input"
          error={error}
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
        <OutputPane
          label="Output"
          value={rendered?.ok ? rendered.value : ""}
          rows={16}
          placeholder="The formatted JSON"
        />
      </Columns>
      {stats && (
        <div className="flex flex-wrap gap-2">
          <Tag status="ok">Valid</Tag>
          {duplicates.length > 0 && (
            <Tag status="warn">
              Repeated keys: {describeDuplicates(duplicates)} (kept here; a parser reads the last)
            </Tag>
          )}
          <Tag variant="outline">Root: {stats.kind}</Tag>
          <Tag variant="outline">{stats.keys} keys</Tag>
          <Tag variant="outline">Depth {stats.depth}</Tag>
          <Tag variant="outline">{stats.bytes} bytes</Tag>
        </div>
      )}
    </CodeTool>
  );
}
