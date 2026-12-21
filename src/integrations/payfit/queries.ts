import { queryOptions } from "@tanstack/react-query";
import { blockDays, type Month } from "./calendar";
import { fetchAbsences, fetchPeople, fetchTeams, WorkerAuthError } from "./client";
import type { WorkerConfig } from "./config";

/** The worker keeps PayFit's feed an hour; a few minutes here are enough. */
const STALE_MS = 5 * 60 * 1000;

const retry = (count: number, e: unknown) => !(e instanceof WorkerAuthError) && count < 2;

const notConnected = () => {
  throw new Error("Not connected.");
};

export function peopleQueryOptions(config: WorkerConfig | null) {
  return queryOptions({
    queryKey: ["payfit", "people", config?.workerUrl] as const,
    queryFn: () => (config ? fetchPeople(config) : notConnected()),
    enabled: !!config,
    staleTime: STALE_MS,
    retry,
  });
}

export function teamsQueryOptions(config: WorkerConfig | null) {
  return queryOptions({
    queryKey: ["payfit", "teams", config?.workerUrl] as const,
    queryFn: () => (config ? fetchTeams(config) : notConnected()),
    enabled: !!config,
    staleTime: STALE_MS,
    retry,
  });
}

/**
 * Everyone's absences in one block of three months (calendar.blockOf): the
 * calendar asks for the blocks in view, and filters by person itself, so a
 * change of who is shown needs no request.
 */
export function absencesQueryOptions(config: WorkerConfig | null, block: Month) {
  return queryOptions({
    queryKey: ["payfit", "absences", config?.workerUrl, block] as const,
    queryFn: () => (config ? fetchAbsences(config, blockDays(block)) : notConnected()),
    enabled: !!config,
    staleTime: STALE_MS,
    retry,
  });
}
