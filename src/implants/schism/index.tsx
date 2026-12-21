import { Button, Field, Frame, Tag, Textarea } from "@core-nexus/ds";
import { type ReactElement, useDeferredValue, useMemo, useState } from "react";
import { CodeTool, CopyButton } from "../code-kit/CodeTool";
import { diffLines, diffStats, hunks, splitLines, unifiedDiff } from "./core";

const SIGN = { equal: " ", del: "-", add: "+" } as const;

/** Text Diff implant: compares two texts line by line, shows the changes and gives a unified diff. */
export default function DiffTool({
  initialA = "",
  initialB = "",
}: {
  initialA?: string;
  initialB?: string;
}): ReactElement {
  const [a, setA] = useState(initialA);
  const [b, setB] = useState(initialB);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [all, setAll] = useState(false);
  const da = useDeferredValue(a);
  const db = useDeferredValue(b);

  const result = useMemo(
    () =>
      da || db ? diffLines(splitLines(da), splitLines(db), { ignoreCase, ignoreWhitespace }) : null,
    [da, db, ignoreCase, ignoreWhitespace],
  );
  const ops = result?.ok ? result.value : [];
  const stats = diffStats(ops);
  // Folded: the changes with three lines of context, as a review shows them.
  const shown = all ? [{ header: "", ops }] : hunks(ops);
  const patch = result?.ok ? unifiedDiff(ops, "original", "changed") : "";
  const same = result?.ok && stats.added === 0 && stats.removed === 0;

  return (
    <CodeTool
      title="Schism · Text diff"
      intro="Compare two texts line by line."
      status={result && !result.ok ? "error" : same ? "ok" : undefined}
    >
      <div className="grid gap-4 @[48rem]:grid-cols-2">
        <Field label="Original">
          <Textarea
            mono
            resize="vertical"
            rows={10}
            value={a}
            onChange={(e) => setA(e.target.value)}
          />
        </Field>
        <Field label="Changed">
          <Textarea
            mono
            resize="vertical"
            rows={10}
            value={b}
            onChange={(e) => setB(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" selected={ignoreCase} onClick={() => setIgnoreCase(!ignoreCase)}>
          Ignore case
        </Button>
        <Button
          size="sm"
          selected={ignoreWhitespace}
          title="Leading and trailing spaces, and runs of spaces"
          onClick={() => setIgnoreWhitespace(!ignoreWhitespace)}
        >
          Ignore whitespace
        </Button>
        <Button
          size="sm"
          selected={all}
          onClick={() => setAll(!all)}
          title="Show the unchanged lines too"
        >
          Full text
        </Button>
        <Button
          size="sm"
          disabled={!a && !b}
          onClick={() => {
            setA(b);
            setB(a);
          }}
        >
          Swap sides
        </Button>
        <CopyButton text={patch} label="Copy unified diff" />
      </div>
      {result && !result.ok && <Tag status="error">{result.error}</Tag>}
      {result?.ok && (
        <>
          <div className="flex flex-wrap gap-2">
            {same ? (
              <Tag status="ok">Identical</Tag>
            ) : (
              <>
                <Tag variant="outline">+{stats.added} added</Tag>
                <Tag variant="outline">−{stats.removed} removed</Tag>
              </>
            )}
            <Tag variant="outline">{stats.unchanged} unchanged</Tag>
          </div>
          {!same && (
            <Frame className="max-h-[36rem] overflow-auto p-2">
              <table className="w-full border-collapse font-mono text-[18px] leading-tight">
                <tbody>
                  {shown.map((h) => [
                    // Hunk headers are unique: each starts at its own lines.
                    h.header && (
                      <tr key={h.header}>
                        <td colSpan={4} className="py-1 opacity-70">
                          {h.header}
                        </td>
                      </tr>
                    ),
                    ...h.ops.map((o) => (
                      <tr
                        key={`${o.type}:${"a" in o ? o.a : ""}:${"b" in o ? o.b : ""}`}
                        className={
                          o.type === "add"
                            ? "pinv"
                            : o.type === "del"
                              ? "line-through decoration-1"
                              : undefined
                        }
                      >
                        <td className="w-[1%] select-none pr-2 text-right opacity-70">
                          {"a" in o ? o.a : ""}
                        </td>
                        <td className="w-[1%] select-none pr-2 text-right opacity-70">
                          {"b" in o ? o.b : ""}
                        </td>
                        <td className="w-[1%] select-none pr-2">{SIGN[o.type]}</td>
                        <td className="whitespace-pre-wrap break-all">{o.text || " "}</td>
                      </tr>
                    )),
                  ])}
                </tbody>
              </table>
            </Frame>
          )}
        </>
      )}
    </CodeTool>
  );
}
