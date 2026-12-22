/** A data file the server did not give; `status` is the HTTP status. */
export class DataFetchError extends Error {
  override readonly name = "DataFetchError";
  readonly status: number;

  constructor(name: string, status: number) {
    super(`Could not load ${name} (HTTP ${status}).`);
    this.status = status;
  }
}

/**
 * The body of a data file's response. Every file is in the repository, an
 * empty one included: a 404 is a failure like the others, not "no data".
 */
export async function readBody(name: string, res: Response): Promise<string> {
  if (!res.ok) throw new DataFetchError(name, res.status);
  return res.text();
}

export function recordToList<T>(
  record: Record<string, Omit<T, "id">>,
): (Omit<T, "id"> & { id: string })[] {
  return Object.entries(record).map(([id, data]) => ({ id, ...data }));
}

/** The entry of an id, which comes from the URL: "constructor" is not one. */
export function pickFromRecord<T>(
  record: Record<string, Omit<T, "id">>,
  id: string,
): (Omit<T, "id"> & { id: string }) | undefined {
  const entry = Object.hasOwn(record, id) ? record[id] : undefined;
  return entry ? { id, ...entry } : undefined;
}
