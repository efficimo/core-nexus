import {
  AESVault,
  type Cipher,
  encryptedKeyCodec,
  jwkKeyCodec,
  type KeyCodec,
  type KeyStore,
  PersistentKey,
} from "@efficimo/cipher";
import { IndexedDbKeyStore } from "@efficimo/cipher/key-store/indexeddb";
import type { z } from "zod";

/**
 * What the integrations (youtrack, payfit) share: how a connection is kept
 * for one user, never by the data's shared master key.
 * - Each integration has an AES-GCM key per user, generated once, stored
 *   wrapped by the user's RSA key: encryptedKeyCodec(jwkKeyCodec) through
 *   RSA-OAEP (the JWK of an AES-256 key, ~100 bytes, fits RSA-OAEP's 190; a
 *   token never goes through RSA). Unwrapped, it comes back non-extractable.
 * - The connection, as JSON, is encrypted by that key (AESVault: AES-GCM,
 *   random IV).
 * - The RSA private key is unlocked by the password at sign-in only. For the
 *   session, the unwrapped key waits in IndexedDB, non-extractable, so a
 *   reload does not ask for the password again.
 */

/** The storage of the entries: localStorage in the app, a Map in tests. */
export type EntryStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type Integration = {
  /** Its object store in the session database. */
  name: string;
  /** The start of its localStorage entries, a section of storage/sections.ts. */
  prefix: string;
  /** The IndexedDB database holding its key for the session. */
  sessionDatabase: string;
};

export const YOUTRACK: Integration = {
  name: "youtrack",
  prefix: "#core-nexus/youtrack/",
  sessionDatabase: "core-nexus-session",
};
export const PAYFIT: Integration = {
  name: "payfit",
  prefix: "#core-nexus/payfit/",
  sessionDatabase: "core-nexus-session-payfit",
};

/** Where a key waits for the session. */
export type SessionSlot = Pick<Integration, "name" | "sessionDatabase">;

/** The key of the app's own data (data/session.ts), kept the same way. */
export const DATA: SessionSlot = { name: "data", sessionDatabase: "core-nexus-session-data" };

/** Every session database, deleted when the session ends. */
export const SESSION_DATABASES = [DATA, YOUTRACK, PAYFIT].map((i) => i.sessionDatabase);

/**
 * The entry holding the signed-in user's id (userIdOf), for a reload. Named
 * after what it held first, the kid; erased at sign-out and by a new build.
 */
export const USER_ENTRY = "#core-nexus/user-kid";

export const keyEntry = (i: Integration, userId: string) => `${i.prefix}${userId}/key`;
export const connectionEntry = (i: Integration, userId: string) =>
  `${i.prefix}${userId}/connection`;

/* ── The user ─────────────────────────────────────────────────────────── */

/**
 * The id a user's entries are stored under: a fingerprint of their RSA public
 * key (the JWK thumbprint of RFC 7638, cut to 128 bits, base64url). Not their
 * `kid`: that one names the master key, the same for every user, and changes
 * when it is rotated. A new password keeps the key pair, hence the id.
 */
export async function userIdOf(publicKey: JsonWebKey): Promise<string> {
  const { e, kty, n } = publicKey;
  if (kty !== "RSA" || !e || !n) throw new Error("Not an RSA public key.");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify({ e, kty, n })),
  );
  return btoa(String.fromCharCode(...new Uint8Array(digest, 0, 16)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/* ── The user's key ───────────────────────────────────────────────────── */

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
 * The user's key for an integration: unwrapped by `rsa` (its private key
 * unlocked), or generated and stored wrapped by its public key on first use.
 * Rejects when the stored key does not open with `rsa`.
 */
export function unlockTokenKey(
  integration: Integration,
  userId: string,
  rsa: Cipher<string, string>,
  storage: EntryStorage,
): Promise<CryptoKey> {
  const codec = encryptedKeyCodec(jwkKeyCodec({ name: "AES-GCM" }), rsa);
  return new PersistentKey(new WrappedKeyStore(storage, keyEntry(integration, userId), codec), () =>
    crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]),
  ).get();
}

/**
 * unlockTokenKey, with a way out when the stored key does not open: nothing
 * can read it any more, nor the connection it sealed. Both are erased and a
 * new key takes over; `lost` says a connection has to be made again.
 */
export async function unlockOrRenewTokenKey(
  integration: Integration,
  userId: string,
  rsa: Cipher<string, string>,
  storage: EntryStorage,
): Promise<{ key: CryptoKey; lost: boolean }> {
  try {
    return { key: await unlockTokenKey(integration, userId, rsa, storage), lost: false };
  } catch {
    const lost = storage.getItem(connectionEntry(integration, userId)) !== null;
    storage.removeItem(connectionEntry(integration, userId));
    storage.removeItem(keyEntry(integration, userId));
    return { key: await unlockTokenKey(integration, userId, rsa, storage), lost };
  }
}

/* ── The key, for the session ─────────────────────────────────────────── */

function sessionKeys(integration: SessionSlot, userId: string): IndexedDbKeyStore<CryptoKey> {
  return new IndexedDbKeyStore<CryptoKey>({
    databaseName: integration.sessionDatabase,
    objectStoreName: integration.name,
    entryName: userId,
    isStoredKey: (v): v is CryptoKey => v instanceof CryptoKey,
  });
}

/** The key kept for the session; null when there is none, or no IndexedDB. */
export function readSessionKey(
  integration: SessionSlot,
  userId: string,
): Promise<CryptoKey | null> {
  return sessionKeys(integration, userId)
    .read()
    .catch(() => null);
}

/** Keeps the key for the session, in place of any other. Without IndexedDB, a reload signs out. */
export async function keepSessionKey(
  integration: SessionSlot,
  userId: string,
  key: CryptoKey,
): Promise<void> {
  // The store never replaces a key: an older one would win over this one.
  dropSessionKeys(integration);
  await sessionKeys(integration, userId)
    .createIfAbsent(key)
    .catch(() => undefined);
}

export function dropSessionKeys(integration: SessionSlot): void {
  if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(integration.sessionDatabase);
}

/* ── The sealed connection ────────────────────────────────────────────── */

/** An integration's connection of one user, encrypted by their key. */
export class SealedVault<T> {
  private readonly cipher: AESVault;
  private readonly entry: string;

  constructor(
    integration: Integration,
    userId: string,
    key: CryptoKey,
    private readonly schema: z.ZodType<T>,
    private readonly storage: EntryStorage,
  ) {
    this.cipher = AESVault.fromKey(key);
    this.entry = connectionEntry(integration, userId);
  }

  /**
   * Seals and stores. `check` runs between the encryption and the write, and
   * throws to give up: a connection erased meanwhile must not come back.
   */
  async save(value: T, check?: () => void): Promise<void> {
    const sealed = await this.cipher.encrypt(JSON.stringify(value));
    check?.();
    this.storage.setItem(this.entry, sealed);
  }

  /** The connection, or null: none stored, or unreadable (then erased). */
  async load(): Promise<T | null> {
    const stored = this.storage.getItem(this.entry);
    if (!stored) return null;
    try {
      return this.schema.parse(JSON.parse(await this.cipher.decrypt(stored)));
    } catch {
      this.clear();
      return null;
    }
  }

  exists(): boolean {
    return this.storage.getItem(this.entry) !== null;
  }

  /** Erases the connection. The wrapped key stays: it holds nothing of the integration. */
  clear(): void {
    this.storage.removeItem(this.entry);
  }
}

/* ── The other tabs ───────────────────────────────────────────────────── */

/**
 * Runs `task` alone among the tabs (Web Locks). Without that API it runs
 * unprotected: `task` must stay correct then, if less efficient.
 */
export function exclusive<T>(name: string, task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  return locks ? (locks.request(name, task) as Promise<T>) : task();
}

/** Follows what another tab does to the connection of `userId()`, the user this tab has open. */
export function watchOtherTabs(
  integration: Integration,
  userId: () => string | null,
  on: {
    /** Signed out, another user signed in, or the key replaced. */
    signOut: () => void;
    /** The connection was erased. */
    disconnect: () => void;
    /** The connection was written: made, renewed, or marked as refused. */
    change: () => void;
  },
): void {
  if (typeof addEventListener !== "function") return;
  // The browser sends `storage` to the other tabs only, never to the one that wrote.
  addEventListener("storage", (e: StorageEvent) => {
    const id = userId();
    if (id === null) return;
    // A null key: the whole storage was cleared.
    if (e.key === null || e.key === USER_ENTRY || e.key === keyEntry(integration, id)) {
      on.signOut();
    } else if (e.key === connectionEntry(integration, id)) {
      if (e.newValue === null) on.disconnect();
      else on.change();
    }
  });
}
