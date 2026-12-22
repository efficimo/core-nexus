import { queryOptions } from "@tanstack/react-query";
import { toBoard } from "./board";
import { sortBoards } from "./boards";
import { youtrackGet } from "./client";
import { ISSUE_DETAIL_FIELDS, issueDetailSchema, toIssueDetail } from "./issue";
import {
  AGILE_FIELDS,
  agilesSchema,
  BOARD_FIELDS,
  ME_FIELDS,
  meSchema,
  sprintBoardSchema,
} from "./schemas";

/** Who the user is in YouTrack: the same for as long as they are connected. */
export const meQueryOptions = () =>
  queryOptions({
    queryKey: ["youtrack", "me"],
    queryFn: () => youtrackGet("users/me", ME_FIELDS, meSchema),
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });

/** The user's agile boards, favourites first. */
export const boardsQueryOptions = () =>
  queryOptions({
    queryKey: ["youtrack", "agiles"],
    queryFn: async () =>
      sortBoards(await youtrackGet("agiles", AGILE_FIELDS, agilesSchema, { $top: "500" })),
    retry: false,
  });

/** The board of an agile, as YouTrack shows it: its query, its columns, its swimlanes. */
export const boardQueryOptions = (agileId: string) =>
  queryOptions({
    queryKey: ["youtrack", "board", agileId],
    queryFn: async () =>
      toBoard(
        await youtrackGet(
          `agiles/${encodeURIComponent(agileId)}/sprints/current/board`,
          BOARD_FIELDS,
          sprintBoardSchema,
        ),
      ),
    retry: false,
    // Live events (live.ts) reload it; this is the safety net, while the tab
    // is visible, and as soon as the window gets the focus back.
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });

/** The detail of one issue, for the dialog a card opens. */
export const issueQueryOptions = (idReadable: string) =>
  queryOptions({
    queryKey: ["youtrack", "issue", idReadable],
    queryFn: async () =>
      toIssueDetail(
        await youtrackGet(
          `issues/${encodeURIComponent(idReadable)}`,
          ISSUE_DETAIL_FIELDS,
          issueDetailSchema,
        ),
      ),
    retry: false,
  });
