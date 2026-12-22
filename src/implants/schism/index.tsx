import { Button, CopyButton, Field, Frame, Tag, Textarea } from "@core-nexus/ds";
import { type ReactElement, useDeferredValue, useMemo, useState } from "react";
import { CodeTool, Columns } from "../code-kit/CodeTool";
import {
  diffLines,
  diffStats,
  endsWithoutNewline,
  hunks,
  patchOps,
  splitLines,
  unifiedDiff,
} from "./core";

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
  const { ops, stats, folded, patch } = useMemo(() => {
    const ops = result?.ok ? result.value : [];
    return {
      ops,
      stats: diffStats(ops),
      // Folded: the changes with three lines of context, as a review shows them.
      folded: hunks(ops),
      patch: unifiedDiff(patchOps(ops, da, db, { ignoreWhitespace }), "original", "changed"),
    };
  }, [result, da, db, ignoreWhitespace]);
  const shown = all ? [{ header: "", ops }] : folded;
  const same = result?.ok && stats.added === 0 && stats.removed === 0;
  // The lines are equal, but not the texts: the patch has the final newline to add or remove.
  const newlineOnly = same && patch !== "";

  return (
    <CodeTool
      title="Schism · Text diff"
      intro="Compare two texts line by line."
      status={result && !result.ok ? "error" : same && !newlineOnly ? "ok" : undefined}
    >
      <Columns>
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
      </Columns>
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
              <Tag status={newlineOnly ? "warn" : "ok"}>
                {newlineOnly ? "Same lines" : "Identical"}
              </Tag>
            ) : (
              <>
                <Tag variant="outline">+{stats.added} added</Tag>
                <Tag variant="outline">−{stats.removed} removed</Tag>
              </>
            )}
            <Tag variant="outline">{stats.unchanged} unchanged</Tag>
            {!(ignoreWhitespace && same) && endsWithoutNewline(da) !== endsWithoutNewline(db) && (
              <Tag variant="outline">
                No newline at the end of{" "}
                {endsWithoutNewline(da) ? "the original" : "the changed text"}
              </Tag>
            )}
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
