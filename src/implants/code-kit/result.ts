/**
 * The outcome of a code tool's pure function: a value, or a message for the
 * user. The tools never throw at the UI: a bad paste is an expected input.
 */
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });

export const fail = <T = never>(error: string): Result<T> => ({ ok: false, error });

/** The message of anything thrown, for a `fail`. */
export function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
