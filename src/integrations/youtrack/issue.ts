import { z } from "zod";

/**
 * The detail of one issue, for the dialog a card opens: everything the card
 * leaves out. Text stays text (description and comments are not rendered as
 * markdown: no HTML from the API ever reaches the page).
 */

const person = z.object({ fullName: z.string().nullish(), login: z.string().nullish() });
const linkedIssue = z.object({
  idReadable: z.string(),
  summary: z.string(),
  resolved: z.number().nullish(),
});
const fieldValue = z.looseObject({
  name: z.string().nullish(),
  fullName: z.string().nullish(),
  login: z.string().nullish(),
  presentation: z.string().nullish(),
  text: z.string().nullish(),
});

export const ISSUE_DETAIL_FIELDS = [
  "id,idReadable,summary,description,created,updated,resolved",
  "reporter(fullName,login),project(name,shortName),tags(name)",
  "parent(issues(idReadable,summary,resolved)),subtasks(issues(idReadable,summary,resolved))",
  "links(direction,linkType(name,sourceToTarget,targetToSource),issues(idReadable,summary,resolved))",
  "customFields($type,name,value(name,login,fullName,text,presentation))",
  "comments(id,text,created,author(fullName,login))",
].join(",");

export const issueDetailSchema = z.object({
  id: z.string(),
  idReadable: z.string(),
  summary: z.string(),
  description: z.string().nullish(),
  created: z.number().nullish(),
  updated: z.number().nullish(),
  resolved: z.number().nullish(),
  reporter: person.nullish(),
  project: z.object({ name: z.string(), shortName: z.string().nullish() }).nullish(),
  tags: z.array(z.object({ name: z.string() })).default([]),
  parent: z.object({ issues: z.array(linkedIssue).default([]) }).nullish(),
  subtasks: z.object({ issues: z.array(linkedIssue).default([]) }).nullish(),
  links: z
    .array(
      z.object({
        direction: z.string().nullish(),
        linkType: z
          .object({
            name: z.string().nullish(),
            sourceToTarget: z.string().nullish(),
            targetToSource: z.string().nullish(),
          })
          .nullish(),
        issues: z.array(linkedIssue).default([]),
      }),
    )
    .default([]),
  customFields: z
    .array(
      z.object({
        $type: z.string().nullish(),
        name: z.string(),
        value: z
          .union([fieldValue, z.array(fieldValue), z.string(), z.number(), z.boolean()])
          .nullish(),
      }),
    )
    .default([]),
  comments: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().nullish(),
        created: z.number().nullish(),
        author: person.nullish(),
      }),
    )
    .default([]),
});

export type LinkedIssue = { idReadable: string; summary: string; resolved: boolean };

export type IssueDetail = {
  id: string;
  idReadable: string;
  summary: string;
  description: string;
  project?: string;
  reporter?: string;
  created?: number;
  updated?: number;
  resolved: boolean;
  tags: string[];
  /** The custom fields that have a value, in YouTrack's order; `url` when the value is a link. */
  fields: { name: string; value: string; url: boolean }[];
  parent?: LinkedIssue;
  subtasks: LinkedIssue[];
  /** Other links, by their label as seen from this issue ("relates to", "is required for"…). */
  links: { label: string; issues: LinkedIssue[] }[];
  comments: { id: string; author?: string; created?: number; text: string }[];
};

type Raw = z.infer<typeof issueDetailSchema>;
type RawValue = Raw["customFields"][number]["value"];

const nameOf = (p?: { fullName?: string | null; login?: string | null } | null) =>
  p?.fullName || p?.login || undefined;

const linked = (i: z.infer<typeof linkedIssue>): LinkedIssue => ({
  idReadable: i.idReadable,
  summary: i.summary,
  resolved: i.resolved != null,
});

/** One custom field value as text; "" when empty. Dates (ms) as YYYY-MM-DD. */
export function fieldText(type: string | null | undefined, value: RawValue): string {
  if (value == null) return "";
  if (Array.isArray(value))
    return value
      .map((v) => fieldText(type, v))
      .filter(Boolean)
      .join(", ");
  if (typeof value === "number") {
    return type?.includes("Date") ? new Date(value).toISOString().slice(0, 10) : String(value);
  }
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return value.name || value.fullName || value.presentation || value.text || value.login || "";
}

export function toIssueDetail(raw: Raw): IssueDetail {
  const parent = raw.parent?.issues[0];
  return {
    id: raw.id,
    idReadable: raw.idReadable,
    summary: raw.summary,
    description: raw.description ?? "",
    project: raw.project?.name,
    reporter: nameOf(raw.reporter),
    created: raw.created ?? undefined,
    updated: raw.updated ?? undefined,
    resolved: raw.resolved != null,
    tags: raw.tags.map((t) => t.name),
    fields: raw.customFields.flatMap((f) => {
      const value = fieldText(f.$type, f.value);
      return value ? [{ name: f.name, value, url: /^https?:\/\/\S+$/.test(value) }] : [];
    }),
    parent: parent ? linked(parent) : undefined,
    subtasks: (raw.subtasks?.issues ?? []).map(linked),
    links: raw.links.flatMap((l) => {
      // Parent and subtasks have their own place.
      if (!l.issues.length || l.linkType?.name === "Subtask") return [];
      const label =
        (l.direction === "INWARD" ? l.linkType?.targetToSource : l.linkType?.sourceToTarget) ||
        l.linkType?.name ||
        "linked to";
      return [{ label, issues: l.issues.map(linked) }];
    }),
    comments: raw.comments.map((c) => ({
      id: c.id,
      author: nameOf(c.author),
      created: c.created ?? undefined,
      text: c.text ?? "",
    })),
  };
}
