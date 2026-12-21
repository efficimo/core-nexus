import { Button, Field, Frame, Input, Tag, Textarea } from "@core-nexus/ds";
import { type ReactElement, useDeferredValue, useMemo, useState } from "react";
import { CodeTool, CopyButton, Pane } from "../code-kit/CodeTool";
import { compile, FLAGS, findMatches, MATCH_LIMIT, replaceAll, segments } from "./core";

/** At most this many matches are detailed below the preview. */
const DETAIL_LIMIT = 100;

/**
 * Regex implant: tests a JavaScript regular expression against a text,
 * highlights the matches, lists their groups and previews a replacement.
 * It runs the browser's own engine, the one the app code will use.
 */
export default function RegexTool({
  initialPattern = "",
  initialText = "",
}: {
  initialPattern?: string;
  initialText?: string;
}): ReactElement {
  const [pattern, setPattern] = useState(initialPattern);
  const [flags, setFlags] = useState("");
  const [text, setText] = useState(initialText);
  const [replacement, setReplacement] = useState("");
  const [replacing, setReplacing] = useState(false);
  // Typing stays fluid on a long text: the matching follows a step behind.
  const deferredText = useDeferredValue(text);

  const compiled = useMemo(() => (pattern ? compile(pattern, flags) : null), [pattern, flags]);
  const found = useMemo(
    () => (compiled?.ok ? findMatches(compiled.value, deferredText) : null),
    [compiled, deferredText],
  );
  const parts = useMemo(
    () => (found ? segments(deferredText, found.matches) : []),
    [found, deferredText],
  );
  const replaced =
    compiled?.ok && replacing ? replaceAll(compiled.value, deferredText, replacement) : "";

  const toggle = (f: string) =>
    setFlags((cur) => {
      if (cur.includes(f)) return cur.replace(f, "");
      // u and v cannot be combined: picking one drops the other.
      const without = f === "u" ? cur.replace("v", "") : f === "v" ? cur.replace("u", "") : cur;
      return without + f;
    });

  return (
    <CodeTool
      title="Patternist · Regex tester"
      intro="Test a JavaScript regular expression: matches, groups and replacement."
      status={
        compiled && !compiled.ok
          ? "error"
          : found
            ? found.matches.length
              ? "ok"
              : "warn"
            : undefined
      }
    >
      <Field label="Pattern" error={compiled && !compiled.ok ? compiled.error : undefined}>
        <Input
          prompt="/"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          spellCheck={false}
          placeholder="(?<year>\d{4})-(\d{2})  or a /literal/gi"
          suffix={<span aria-hidden="true">/g{flags}</span>}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        {FLAGS.map((f) => (
          <Button
            key={f.flag}
            size="sm"
            selected={flags.includes(f.flag)}
            title={f.title}
            onClick={() => toggle(f.flag)}
          >
            {f.label}
          </Button>
        ))}
        <Button size="sm" selected={replacing} onClick={() => setReplacing(!replacing)}>
          Replace
        </Button>
      </div>
      <div className="grid gap-4 @[48rem]:grid-cols-2">
        <Field label="Test text">
          <Textarea
            mono
            resize="vertical"
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="The text to search"
          />
        </Field>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-[14px] uppercase">Matches</span>
            {found && (
              <Tag variant="outline">
                {found.truncated ? `First ${MATCH_LIMIT}` : found.matches.length}{" "}
                {found.matches.length === 1 ? "match" : "matches"}
              </Tag>
            )}
          </div>
          <Frame className="max-h-[24rem] min-h-[8rem] overflow-auto p-3">
            <pre className="whitespace-pre-wrap break-all font-mono text-[18px] leading-tight">
              {parts.map((p, i) =>
                p.match === undefined ? (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the segments only change all at once.
                  <span key={i}>{p.text}</span>
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: idem.
                  <mark key={i} className="pinv" title={`Match ${p.match + 1}`}>
                    {p.text}
                  </mark>
                ),
              )}
            </pre>
          </Frame>
        </div>
      </div>
      {replacing && (
        <div className="grid gap-4 @[48rem]:grid-cols-2">
          <Field label="Replacement ($1, $<name>, $&)">
            <Input
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              spellCheck={false}
              placeholder="$<year>/$2"
            />
          </Field>
          <Pane label="Result" actions={<CopyButton text={replaced} />}>
            <Textarea mono readOnly resize="vertical" rows={6} value={replaced} />
          </Pane>
        </div>
      )}
      {found && found.matches.length > 0 && (
        <div className="flex flex-col gap-2 text-[16px] leading-tight">
          {found.matches.slice(0, DETAIL_LIMIT).map((m, i) => (
            <div key={m.index} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <Tag variant="outline">#{i + 1}</Tag>
              <span className="opacity-70">
                {m.index}–{m.end}
              </span>
              <code className="pinv px-1 font-mono break-all">{m.text || "(empty)"}</code>
              {m.groups.map((g, j) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: groups are positional.
                <span key={j} className="font-mono">
                  ${j + 1}={g === undefined ? "—" : JSON.stringify(g)}
                </span>
              ))}
              {Object.entries(m.named).map(([name, g]) => (
                <span key={name} className="font-mono">
                  {name}={g === undefined ? "—" : JSON.stringify(g)}
                </span>
              ))}
            </div>
          ))}
          {found.matches.length > DETAIL_LIMIT && (
            <p className="opacity-70">The first {DETAIL_LIMIT} are detailed.</p>
          )}
        </div>
      )}
    </CodeTool>
  );
}
