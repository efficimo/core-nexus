import { z } from "zod";
import { type EntryStorage, PAYFIT, SealedVault } from "../session";

/**
 * The worker connection at rest: URL and tokens, nothing of it in clear, one
 * entry per user (session.ts).
 */

export const storedWorkerSchema = z.object({
  workerUrl: z.string(),
  token: z.string(),
  adminToken: z.string().optional(),
});
export type StoredWorker = z.infer<typeof storedWorkerSchema>;

export type WorkerVault = SealedVault<StoredWorker>;

export function workerVault(userId: string, key: CryptoKey, storage: EntryStorage): WorkerVault {
  return new SealedVault(PAYFIT, userId, key, storedWorkerSchema, storage);
}
