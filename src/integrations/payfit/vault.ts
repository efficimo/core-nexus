import { AESVault } from "@efficimo/cipher";
import { z } from "zod";
import type { EntryStorage } from "../youtrack/vault";

/**
 * The worker connection at rest (URL and token: nothing of it in clear), one
 * entry per user (kid), encrypted by the user's own key for this page, kept
 * like YouTrack's: generated once, stored wrapped by the user's RSA key,
 * unwrapped at sign-in (unlockTokenKey, entry keyEntry below).
 */

const PREFIX = "#core-nexus/payfit";
export const keyEntry = (kid: string) => `${PREFIX}/${kid}/key`;
export const connectionEntry = (kid: string) => `${PREFIX}/${kid}/connection`;

export const storedWorkerSchema = z.object({
  workerUrl: z.string(),
  token: z.string(),
  adminToken: z.string().optional(),
});
export type StoredWorker = z.infer<typeof storedWorkerSchema>;

/** The sealed connection of one user, encrypted by their key. */
export class WorkerVault {
  private readonly cipher: AESVault;

  constructor(
    private readonly kid: string,
    key: CryptoKey,
    private readonly storage: EntryStorage,
  ) {
    this.cipher = AESVault.fromKey(key);
  }

  async save(worker: StoredWorker): Promise<void> {
    this.storage.setItem(
      connectionEntry(this.kid),
      await this.cipher.encrypt(JSON.stringify(worker)),
    );
  }

  /** The connection, or null: none stored, or unreadable (then erased). */
  async load(): Promise<StoredWorker | null> {
    const stored = this.storage.getItem(connectionEntry(this.kid));
    if (!stored) return null;
    try {
      return storedWorkerSchema.parse(JSON.parse(await this.cipher.decrypt(stored)));
    } catch {
      this.clear();
      return null;
    }
  }

  clear(): void {
    this.storage.removeItem(connectionEntry(this.kid));
  }
}
