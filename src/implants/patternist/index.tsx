import { Button, Field, Frame, Input, Tag, Textarea } from "@core-nexus/ds";
import { type ReactElement, startTransition, useEffect, useMemo, useRef, useState } from "react";
import { CodeTool, Columns, OutputPane } from "../code-kit/CodeTool";
import { errorOf, type Result } from "../code-kit/result";
import { compile, FLAGS, type Found, type Job, MATCH_LIMIT, segments } from "./core";
import { createRunner, type Runner } from "./runner";

/** At most this many matches are detailed below the preview. */
const DETAIL_LIMIT = 100;
/** A search shorter than this ends without a "Searching…" that would only flicker. */
const SLOW_MS = 200;

const spawn = () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

type Outcome = { job: Job; result: Result<Found> };

/**
 * Runs the job in the worker. The last outcome stays, with the job it answers,
 * until the next one comes: the matches never apply to another text.
 */
function useSearch(job: Job | null): { outcome: Outcome | null; slow: boolean } {
  const runner = useRef<Runner | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [slow, setSlow] = useState(false);
  useEffect(() => () => runner.current?.stop(), []);
  useEffect(() => {
    if (!job) {
      runner.current?.stop();
      return;
    }
    runner.current ??= createRunner(spawn);
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    runner.current.run(job, (result) => {
      window.clearTimeout(timer);
      setSlow(false);
      // Typing goes before drawing up to MATCH_LIMIT matches.
      startTransition(() => setOutcome({ job, result }));
    });
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [job]);
  return { outcome: job && outcome, slow };
}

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
  const compiled = useMemo(() => (pattern ? compile(pattern, flags) : null), [pattern, flags]);
  const job = useMemo<Job | null>(() => {
    if (!compiled?.ok) return null;
    const { source, flags } = compiled.value;
    return { source, flags, text, replacement: replacing ? replacement : undefined };
  }, [compiled, text, replacing, replacement]);
  const { outcome, slow } = useSearch(job);
  const found = outcome?.result.ok ? outcome.result.value : null;
  const failure = errorOf(outcome?.result ?? null);
  const parts = useMemo(
    () => (outcome?.result.ok ? segments(outcome.job.text, outcome.result.value.matches) : []),
    [outcome],
  );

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
        errorOf(compiled) || failure
          ? "error"
          : found
            ? found.matches.length
              ? "ok"
              : "warn"
            : undefined
      }
    >
      <Field label="Pattern" error={errorOf(compiled)}>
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
      <Columns>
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
            {slow ? (
              <Tag variant="outline">Searching…</Tag>
            ) : (
              failure && <Tag status="error">{failure}</Tag>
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
      </Columns>
      {replacing && (
        <Columns>
          <Field label="Replacement ($1, $<name>, $&)">
            <Input
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              spellCheck={false}
              placeholder="$<year>/$2"
            />
          </Field>
          <OutputPane label="Result" value={found?.replaced ?? ""} rows={6} />
        </Columns>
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
