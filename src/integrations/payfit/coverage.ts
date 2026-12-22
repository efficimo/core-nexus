import { blockOf, type Month } from "./calendar";

/**
 * What is known of the absences, by block of three months (calendar.blockOf).
 * An empty month reads "no one is away": a month whose block is not there
 * has to say so.
 */
export type Coverage = {
  /** The blocks fetched, up to date or not. */
  readonly loaded: readonly Month[];
  /** The blocks that could not be fetched, and of which nothing is known. */
  readonly failed: readonly Month[];
};

export type MonthStatus = "loaded" | "loading" | "failed";

/** The coverage of `blocks`, given the state of each block's request, in the same order. */
export function coverageOf(
  blocks: readonly Month[],
  requests: readonly { readonly data: unknown; readonly error: unknown }[],
): Coverage {
  return {
    loaded: blocks.filter((_, i) => requests[i]?.data !== undefined),
    failed: blocks.filter((_, i) => requests[i]?.data === undefined && !!requests[i]?.error),
  };
}

/** Whether the absences of `month` are known; a block not asked for yet is loading. */
export function monthStatus(month: Month, coverage: Coverage): MonthStatus {
  const block = blockOf(month);
  if (coverage.loaded.includes(block)) return "loaded";
  return coverage.failed.includes(block) ? "failed" : "loading";
}
