import { z } from "zod";

/** `{youtrack}/api/config`: where Hub lives and YouTrack's service id in it (the OAuth scope). */
export const frontendConfigSchema = z.object({
  ring: z.object({ url: z.string(), serviceId: z.string() }),
});

/** Hub's token endpoint, for the code exchange and the refresh. */
export const tokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string().optional(),
  expires_in: z.number().optional(),
  /** Absent on a refresh that keeps the same refresh token. */
  refresh_token: z.string().optional(),
  scope: z.string().optional(),
});
export type TokenResponse = z.infer<typeof tokenResponseSchema>;

/** Fields asked for every board: the `fields` parameter of the request below. */
export const AGILE_FIELDS =
  "id,name,favorite,projects(id,shortName,name),currentSprint(id,name,start,finish)";

export const agileSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Starred by the current user (the star of the Agile boards list). */
  favorite: z.boolean().default(false),
  projects: z
    .array(z.object({ id: z.string(), shortName: z.string(), name: z.string() }))
    .default([]),
  currentSprint: z
    .object({
      id: z.string(),
      name: z.string(),
      start: z.number().nullish(),
      finish: z.number().nullish(),
    })
    .nullish(),
});
export type Agile = z.infer<typeof agileSchema>;
export const agilesSchema = z.array(agileSchema);

/** The user the token belongs to (`/users/me`). */
export const ME_FIELDS = "login,fullName";
export const meSchema = z.object({ login: z.string(), fullName: z.string().nullish() });

/* ── The board of an agile: its columns, swimlanes and cards ─────────── */

/** A card's fields: the custom fields are filtered by name on our side (fields cannot). */
const ISSUE_FIELDS = "id,idReadable,summary,customFields(name,value(name,login,fullName))";
const CELL_FIELDS = `column(id),issuesCount,issues(${ISSUE_FIELDS})`;

/**
 * The current sprint's board (`/agiles/{id}/sprints/current/board`), as the
 * agile shows it: its own query, its columns, its swimlanes. One request.
 */
export const BOARD_FIELDS = [
  "columns(id,collapsed,agileColumn(id,presentation,isResolved,ordinal))",
  `orphanRow(cells(${CELL_FIELDS}))`,
  `trimmedSwimlanes($type,id,collapsed,issue(idReadable,summary),values(name),cells(${CELL_FIELDS}))`,
].join(",");

const customFieldValueSchema = z
  .object({
    name: z.string().nullish(),
    login: z.string().nullish(),
    fullName: z.string().nullish(),
  })
  .passthrough();

export const boardIssueSchema = z.object({
  id: z.string(),
  idReadable: z.string(),
  summary: z.string(),
  customFields: z
    .array(
      z.object({
        name: z.string(),
        value: z
          .union([customFieldValueSchema, z.array(customFieldValueSchema), z.string(), z.number()])
          .nullish(),
      }),
    )
    .default([]),
});
export type BoardIssue = z.infer<typeof boardIssueSchema>;

const cellSchema = z.object({
  column: z.object({ id: z.string() }),
  issuesCount: z.number().default(0),
  issues: z.array(boardIssueSchema).default([]),
});

export const sprintBoardSchema = z.object({
  columns: z.array(
    z.object({
      id: z.string(),
      collapsed: z.boolean().default(false),
      agileColumn: z.object({
        id: z.string(),
        presentation: z.string(),
        isResolved: z.boolean().default(false),
        ordinal: z.number().default(0),
      }),
    }),
  ),
  orphanRow: z.object({ cells: z.array(cellSchema).default([]) }).nullish(),
  trimmedSwimlanes: z
    .array(
      z.object({
        $type: z.string().optional(),
        id: z.string(),
        collapsed: z.boolean().default(false),
        issue: z.object({ idReadable: z.string(), summary: z.string() }).nullish(),
        values: z.array(z.object({ name: z.string() })).nullish(),
        cells: z.array(cellSchema).default([]),
      }),
    )
    .default([]),
});
export type SprintBoard = z.infer<typeof sprintBoardSchema>;
