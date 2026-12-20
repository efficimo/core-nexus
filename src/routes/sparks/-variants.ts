import type { Status, TagVariant } from "@core-nexus/ds";
import type { Spark } from "@core-nexus/types/spark";

/** How a spark's status reads as a Tag: an idea is a draft (outline). */
export const sparkTag = {
  idea: { variant: "outline" },
  "in-progress": { variant: "outline", status: "warn" },
  done: { variant: "solid", status: "ok" },
} as const satisfies Record<Spark["status"], { variant: TagVariant; status?: Status }>;
