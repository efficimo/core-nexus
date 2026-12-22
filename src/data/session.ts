import { AESVault, FileCipher } from "@core-nexus/user-vault";
import { LocalStorage } from "@efficimo/storage";
import { DATA, dropSessionKeys, keepSessionKey, readSessionKey } from "../integrations/session";

/**
 * The signed-in session of the app: the user's email, and the key that opens
 * data/*.json.enc. Like the integrations' keys, that one waits in IndexedDB,
 * non-extractable: a script of the origin, which other sites share, may use
 * it while it is there but cannot copy it.
 */

const EMAIL = "#core-nexus/user-email";
/** One session per browser: the database holds one key. */
const ENTRY = "current";

let key: CryptoKey | null = null;

/**
 * The session's key; null when signed out. The email goes first at sign-out
 * and in every tab at once: without it the key does not count, even if its
 * database is still being deleted.
 */
async function sessionKey(): Promise<CryptoKey | null> {
  if (!LocalStorage.get(EMAIL)) {
    key = null;
    return null;
  }
  key ??= await readSessionKey(DATA, ENTRY);
  return key;
}

export async function isSignedIn(): Promise<boolean> {
  return (await sessionKey()) !== null;
}

/** Opens the session of `email`. Throws when the browser refuses to store it. */
export async function signIn(email: string, vault: AESVault): Promise<void> {
  LocalStorage.set(EMAIL, email);
  const raw = Uint8Array.from(atob(await vault.export()), (c) => c.charCodeAt(0));
  key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  await keepSessionKey(DATA, ENTRY, key);
}

export function signOut(): void {
  key = null;
  LocalStorage.remove(EMAIL);
  dropSessionKeys(DATA);
}

/** Calls `onSignOut` when another tab signs out: this one forgets its key too. */
export function watchSignOut(onSignOut: () => void): () => void {
  const listen = (e: StorageEvent) => {
    // A null event key: the whole storage was cleared.
    if (e.key !== null && e.key !== EMAIL) return;
    // Signed in again since: nothing to forget.
    if (LocalStorage.get(EMAIL)) return;
    key = null;
    onSignOut();
  };
  window.addEventListener("storage", listen);
  return () => window.removeEventListener("storage", listen);
}

export async function decryptData(encrypted: string): Promise<string> {
  const current = await sessionKey();
  if (!current) throw new Error("Signed out: sign in again to read the data.");
  return FileCipher.from(AESVault.fromKey(current)).decrypt(encrypted.trim());
}
