import { Button, Dialog, Loader, Tag } from "@core-nexus/ds";
import { type IssueDetail, type LinkedIssue, linkLabel } from "@core-nexus/integrations/youtrack";
import type { ReactElement, ReactNode } from "react";

export type IssueState =
  | { status: "loading"; idReadable: string; summary?: string }
  | { status: "error"; idReadable: string; summary?: string; message: string }
  | { status: "ready"; issue: IssueDetail };

type Props = {
  /** The issue shown; none: closed. */
  state?: IssueState;
  onClose: () => void;
  youtrackUrl?: string;
  /** The fields on the right, in this order; null or unset: every field with a value. */
  fields?: readonly string[] | null;
};

/** Long lists (a story can have hundreds of subtasks): the open ones first, then a count. */
const LIST_MAX = 20;

const day = (ms?: number) =>
  ms === undefined
    ? undefined
    : new Date(ms).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function Section({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="plabel-sm opacity-80">{title}</h3>
      {children}
    </section>
  );
}

function IssueLink({
  issue,
  youtrackUrl,
}: {
  issue: LinkedIssue;
  youtrackUrl?: string;
}): ReactElement {
  return (
    <li className={issue.resolved ? "line-through opacity-60" : undefined}>
      {youtrackUrl ? (
        <a
          href={`${youtrackUrl}/issue/${issue.idReadable}`}
          target="_blank"
          rel="noreferrer"
          className="plabel-sm underline-offset-2 hover:underline"
        >
          {issue.idReadable}
        </a>
      ) : (
        <span className="plabel-sm">{issue.idReadable}</span>
      )}{" "}
      <span className="[overflow-wrap:anywhere]">{issue.summary}</span>
    </li>
  );
}

function IssueList({
  issues,
  youtrackUrl,
}: {
  issues: LinkedIssue[];
  youtrackUrl?: string;
}): ReactElement {
  const sorted = [...issues].sort((a, b) => Number(a.resolved) - Number(b.resolved));
  const more = sorted.length - LIST_MAX;
  const done = issues.filter((i) => i.resolved).length;
  return (
    <>
      <ul className="flex flex-col gap-1 text-[15px]">
        {sorted.slice(0, LIST_MAX).map((i) => (
          <IssueLink key={i.idReadable} issue={i} youtrackUrl={youtrackUrl} />
        ))}
      </ul>
      {(more > 0 || done > 0) && (
        <span className="text-[14px] opacity-70">
          {done}/{issues.length} resolved{more > 0 ? ` · +${more} more in YouTrack` : ""}
        </span>
      )}
    </>
  );
}

/** Plain text, line breaks kept: no markdown, no HTML from the API. */
function Text({ children }: { children: string }): ReactElement {
  return (
    <p className="whitespace-pre-wrap text-[15px] leading-snug [overflow-wrap:anywhere]">
      {children}
    </p>
  );
}

/**
 * The fields chosen for the board (its settings), in that order. By
 * default all of them, but State and Type: the header shows them.
 */
function shownFields(issue: IssueDetail, chosen?: readonly string[] | null): IssueDetail["fields"] {
  if (!chosen) return issue.fields.filter((f) => f.name !== "State" && f.name !== "Type");
  return chosen.flatMap((name) => issue.fields.filter((f) => f.name === name));
}

/** The right column: the chosen fields, a label over its value, then who reported it. */
function Aside({
  issue,
  fields,
}: {
  issue: IssueDetail;
  fields: IssueDetail["fields"];
}): ReactElement {
  return (
    <aside className="flex flex-col gap-4">
      {fields.length > 0 && (
        <dl className="flex flex-col gap-3">
          {fields.map((f) => (
            <div key={f.name} className="flex min-w-0 flex-col gap-1">
              <dt className="plabel-sm opacity-80">{f.name}</dt>
              <dd className="text-[15px] leading-snug [overflow-wrap:anywhere]">
                {f.url ? (
                  <a
                    href={f.value}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2"
                  >
                    {linkLabel(f.value) ?? f.value}
                  </a>
                ) : (
                  f.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-[14px] opacity-70">
        {issue.reporter ? `Reported by ${issue.reporter}` : "Reported"}
        {issue.created ? ` on ${day(issue.created)}` : ""}
        {issue.updated ? `, updated ${day(issue.updated)}` : ""}
      </p>
    </aside>
  );
}

function Detail({
  issue,
  youtrackUrl,
  fields: chosen,
}: {
  issue: IssueDetail;
  youtrackUrl?: string;
  fields?: readonly string[] | null;
}): ReactElement {
  const state = issue.fields.find((f) => f.name === "State");
  const type = issue.fields.find((f) => f.name === "Type");
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="plabel-sm">{issue.idReadable}</span>
        {issue.project && <span className="text-[14px] opacity-70">{issue.project}</span>}
        {state && <Tag>{state.value}</Tag>}
        {type && <Tag variant="outline">{type.value}</Tag>}
        {issue.tags.map((t) => (
          <Tag key={t} variant="outline">
            #{t}
          </Tag>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_calc(64*var(--px))]">
        <div className="flex min-w-0 flex-col gap-5">
          {issue.parent && (
            <Section title="Story">
              <ul>
                <IssueLink issue={issue.parent} youtrackUrl={youtrackUrl} />
              </ul>
            </Section>
          )}

          <Section title="Description">
            {issue.description ? (
              <Text>{issue.description}</Text>
            ) : (
              <p className="opacity-60">No description.</p>
            )}
          </Section>

          {issue.subtasks.length > 0 && (
            <Section title={`Subtasks · ${issue.subtasks.length}`}>
              <IssueList issues={issue.subtasks} youtrackUrl={youtrackUrl} />
            </Section>
          )}

          {issue.links.map((l) => (
            <Section key={l.label} title={l.label}>
              <IssueList issues={l.issues} youtrackUrl={youtrackUrl} />
            </Section>
          ))}

          {issue.comments.length > 0 && (
            <Section title={`Comments · ${issue.comments.length}`}>
              <ol className="flex flex-col gap-3">
                {issue.comments.map((c) => (
                  <li key={c.id} className="flex flex-col gap-1">
                    <span className="text-[14px] opacity-70">
                      {c.author ?? "Someone"}
                      {c.created ? ` · ${day(c.created)}` : ""}
                    </span>
                    <Text>{c.text}</Text>
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </div>
        <Aside issue={issue} fields={shownFields(issue, chosen)} />
      </div>
    </div>
  );
}

/**
 * The full issue behind a card: description, fields, story, subtasks,
 * links, comments. Read only; "Open in YouTrack" to change it.
 */
export function IssueDialog({ state, onClose, youtrackUrl, fields }: Props): ReactElement {
  const id = state?.status === "ready" ? state.issue.idReadable : state?.idReadable;
  const title = state?.status === "ready" ? state.issue.summary : (state?.summary ?? id ?? "");
  return (
    <Dialog open={!!state} onOpenChange={(open) => !open && onClose()} width={240}>
      <Dialog.Title closable>{title}</Dialog.Title>
      <Dialog.Body>
        {state?.status === "loading" && <Loader label={`Loading ${state.idReadable}`} />}
        {state?.status === "error" && <p>{state.message}</p>}
        {state?.status === "ready" && (
          <Detail issue={state.issue} youtrackUrl={youtrackUrl} fields={fields} />
        )}
      </Dialog.Body>
      <Dialog.Actions>
        {youtrackUrl && id && (
          <Button onClick={() => window.open(`${youtrackUrl}/issue/${id}`, "_blank", "noopener")}>
            Open in YouTrack
          </Button>
        )}
      </Dialog.Actions>
    </Dialog>
  );
}
