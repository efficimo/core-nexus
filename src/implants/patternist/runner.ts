import { fail, type Result } from "../code-kit/result";
import type { Found, Job } from "./core";

/** What the worker posts: "ready" once loaded, then a result per job. */
export type Reply = "ready" | Result<Found>;

/** The part of a Worker used here, so the tests can stand in for it. */
export type SearchWorker = Pick<Worker, "postMessage" | "terminate" | "onmessage" | "onerror">;

/** A search still running after this long is stopped. */
export const TIME_LIMIT_MS = 2000;

export type Runner = {
  /** Runs a job; the one before it, if not done, is dropped without an answer. */
  run: (job: Job, done: (result: Result<Found>) => void) => void;
  /** Stops everything; a later `run` starts a new worker. */
  stop: () => void;
};

/**
 * Runs the searches in a worker, the last one asked for only. A regular
 * expression cannot be interrupted: stopping one is ending its worker, and
 * the next job starts another. The time limit counts from the moment the
 * loaded worker takes the job, not from its download.
 */
export function createRunner(spawn: () => SearchWorker, limit = TIME_LIMIT_MS): Runner {
  let worker: SearchWorker | null = null;
  let ready = false;
  let next: { job: Job; done: (result: Result<Found>) => void } | null = null;
  let running: { done: (result: Result<Found>) => void } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const end = () => {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    ready = false;
    running = null;
  };

  const give = () => {
    if (!worker || !ready || running || !next) return;
    const { job, done } = next;
    next = null;
    running = { done };
    timer = setTimeout(() => {
      end();
      done(fail(`Stopped after ${limit / 1000} s: this pattern is too costly on this text`));
    }, limit);
    worker.postMessage(job);
  };

  const start = () => {
    const w = spawn();
    worker = w;
    w.onmessage = (e: MessageEvent<Reply>) => {
      if (w !== worker) return;
      if (e.data === "ready") ready = true;
      else {
        clearTimeout(timer);
        const done = running?.done;
        running = null;
        done?.(e.data);
      }
      give();
    };
    w.onerror = () => {
      if (w !== worker) return;
      const done = running?.done ?? next?.done;
      next = null;
      end();
      done?.(fail("The search could not run in the background"));
    };
  };

  return {
    run(job, done) {
      next = { job, done };
      if (running) end();
      if (!worker) start();
      give();
    },
    stop() {
      next = null;
      end();
    },
  };
}
