import {
  AESVault,
  type Cipher,
  encryptedKeyCodec,
  jwkKeyCodec,
  type KeyCodec,
  type KeyStore,
  PersistentKey,
} from "@efficimo/cipher";
import { z } from "zod";

/**
 * The YouTrack connection at rest (instance URL, client id, Hub, scope,
 * refresh token: nothing of it in clear), one entry per user (kid), never
 * the data's shared master key:
 * - an AES-GCM key of the user's, generated once, stored wrapped by the
 *   user's RSA key: encryptedKeyCodec(jwkKeyCodec) through RSA-OAEP (the
 *   JWK of an AES-256 key, ~100 bytes, fits RSA-OAEP's 190; the token never
 *   goes through RSA). Unwrapped, the key comes back non-extractable;
 * - the connection, as JSON, encrypted by that key (AESVault: AES-GCM,
 *   random IV).
 * The RSA private key is unlocked by the password at sign-in only: without
 * it, the stored key cannot be opened.
 */

/** The storage of the two entries: localStorage in the app, a Map in tests. */
export type EntryStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const PREFIX = "#core-nexus/youtrack";
export const keyEntry = (kid: string) => `${PREFIX}/${kid}/key`;
export const connectionEntry = (kid: string) => `${PREFIX}/${kid}/connection`;

/** What is sealed: the instance (to reconnect and to prefill) and, when connected, the refresh token. */
export const storedConnectionSchema = z.object({
  youtrackUrl: z.string(),
  clientId: z.string(),
  hubUrl: z.string().optional(),
  hub: z.object({ url: z.string(), scope: z.string() }),
  refreshToken: z.string().optional(),
});
export type StoredConnection = z.infer<typeof storedConnectionSchema>;

/** A KeyStore of one wrapped key in an EntryStorage entry. Gives keys back decoded. */
class WrappedKeyStore implements KeyStore<CryptoKey> {
  constructor(
    private readonly storage: EntryStorage,
    private readonly entry: string,
    private readonly codec: KeyCodec<CryptoKey>,
  ) {}

  async read(): Promise<CryptoKey | null> {
    const stored = this.storage.getItem(this.entry);
    return stored ? this.codec.decode(stored) : null;
  }

  async createIfAbsent(candidate: CryptoKey): Promise<CryptoKey> {
    const existing = await this.read();
    if (existing) return existing;
    const encoded = await this.codec.encode(candidate);
    this.storage.setItem(this.entry, encoded);
    // The decoded copy, non-extractable, rather than the generated one.
    return this.codec.decode(encoded);
  }
}

/**
 * The user's token key: unwrapped by `rsa` (its private key unlocked), or
 * generated and stored wrapped by its public key on first use. `entry`: where
 * it is stored, YouTrack's by default; another integration keeps its own key
 * (payfit, the Cycles page).
 */
export function unlockTokenKey(
  kid: string,
  rsa: Cipher<string, string>,
  storage: EntryStorage,
  entry: string = keyEntry(kid),
): Promise<CryptoKey> {
  const codec = encryptedKeyCodec(jwkKeyCodec({ name: "AES-GCM" }), rsa);
  return new PersistentKey(new WrappedKeyStore(storage, entry, codec), () =>
    crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]),
  ).get();
}

/**
 * Erases everything YouTrack holds for one user: the sealed connection
 * (instance, client id, Hub, refresh token). The wrapped key stays: it holds
 * nothing of YouTrack, and keeps the next connection from needing the
 * password again.
 */
export function purgeConnection(kid: string, storage: EntryStorage): void {
  storage.removeItem(connectionEntry(kid));
}

/** The sealed connection of one user, encrypted by their token key. */
export class ConnectionVault {
  private readonly cipher: AESVault;

  constructor(
    private readonly kid: string,
    key: CryptoKey,
    private readonly storage: EntryStorage,
  ) {
    this.cipher = AESVault.fromKey(key);
  }

  async save(connection: StoredConnection): Promise<void> {
    this.storage.setItem(
      connectionEntry(this.kid),
      await this.cipher.encrypt(JSON.stringify(connection)),
    );
  }

  /** The connection, or null: none stored, or unreadable (then erased). */
  async load(): Promise<StoredConnection | null> {
    const stored = this.storage.getItem(connectionEntry(this.kid));
    if (!stored) return null;
    try {
      return storedConnectionSchema.parse(JSON.parse(await this.cipher.decrypt(stored)));
    } catch {
      this.clear();
      return null;
    }
  }

  clear(): void {
    this.storage.removeItem(connectionEntry(this.kid));
  }
}
