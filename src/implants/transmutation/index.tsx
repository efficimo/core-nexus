import { Field, Textarea } from "@core-nexus/ds";
import { type ReactElement, useMemo, useState } from "react";
import { CodeTool, ValueList } from "../code-kit/CodeTool";
import { allCases } from "./core";

/** Case Converter implant: every naming convention of a text at once, line by line. */
export default function CaseTool({ initial = "" }: { initial?: string }): ReactElement {
  const [text, setText] = useState(initial);
  const rows = useMemo(() => (text.trim() ? allCases(text) : []), [text]);

  return (
    <CodeTool
      title="Transmutation · Case converter"
      intro="camelCase, snake_case, kebab-case and the others, line by line."
    >
      <Field label="Text or identifiers">
        <Textarea
          mono
          resize="vertical"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"XMLHttpRequest\nuser_id\nfirst name"}
        />
      </Field>
      {rows.length > 0 && (
        <ValueList rows={rows.map((r) => ({ key: r.id, label: r.label, value: r.value }))} />
      )}
    </CodeTool>
  );
}
