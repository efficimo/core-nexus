import { z } from "zod";
import { type EntryStorage, SealedVault, YOUTRACK } from "../session";
import { instanceUrlSchema } from "./config";

/**
 * The YouTrack connection at rest: instance URL, client id, Hub, scope,
 * refresh token, nothing of it in clear, one entry per user (session.ts).
 */

/** What is sealed: the instance (to reconnect and to prefill) and, when connected, the refresh token. */
export const storedConnectionSchema = z.object({
  youtrackUrl: instanceUrlSchema,
  clientId: z.string(),
  hubUrl: instanceUrlSchema.optional(),
  hub: z.object({ url: instanceUrlSchema, scope: z.string() }),
  refreshToken: z.string().optional(),
});
export type StoredConnection = z.infer<typeof storedConnectionSchema>;

export type ConnectionVault = SealedVault<StoredConnection>;

export function connectionVault(
  userId: string,
  key: CryptoKey,
  storage: EntryStorage,
): ConnectionVault {
  return new SealedVault(YOUTRACK, userId, key, storedConnectionSchema, storage);
}
