import type { Cipher } from "@efficimo/cipher";
import { IndexedDbKeyStore } from "@efficimo/cipher/key-store/indexeddb";
import { useEffect, useSyncExternalStore } from "react";
import { unlockTokenKey } from "../youtrack/vault";
import { fetchPeople } from "./client";
import type { WorkerConfig } from "./config";
import { keyEntry, type StoredWorker, WorkerVault } from "./vault";

/**
 * The worker connection of the signed-in user, kept like the YouTrack one
 * (integrations/youtrack/store.ts):
 * - the URL and the token are given by the user when connecting, checked
 *   against the worker, then stored sealed by a key of the user's (vault.ts);
 * - that key is opened at sign-in with the RSA key the password unlocks, and
 *   kept for the session in IndexedDB, non-extractable, so a reload does not
 *   ask for the password again; signing out deletes it, the sealed
 *   connection stays for the next sign-in.
 */

export type WorkerStatus =
  /** Reading the session key and the connection. */
  | "loading"
  /** No key for this session (signed in before this page existed): sign in again. */
  | "locked"
  | "disconnected"
  | "connected";

export type WorkerSnapshot = {
  status: WorkerStatus;
  /** The connection, when connected: the queries read it. */
  config: WorkerConfig | null;
  /** The worker's URL last used, to prefill the dialog. */
  workerUrl: string | null;
};

const USER_KID = "#core-nexus/user-kid";
const SESSION_DB = "core-nexus-session-payfit";

let vault: WorkerVault | null = null;
let worker: StoredWorker | null = null;
let lastUrl: string | null = null;
let restored: Promise<void> | null = null;

const listeners = new Set<() => void>();
let snapshot: WorkerSnapshot = { status: "loading", config: null, workerUrl: null };

function emit(status?: WorkerStatus): void {
  snapshot = {
    status: status ?? (!vault ? "locked" : worker ? "connected" : "disconnected"),
    config: worker,
    workerUrl: worker?.workerUrl ?? lastUrl,
  };
  for (const l of listeners) l();
}

function sessionKeys(userKid: string): IndexedDbKeyStore<CryptoKey> {
  return new IndexedDbKeyStore<CryptoKey>({
    databaseName: SESSION_DB,
    objectStoreName: "payfit",
    entryName: userKid,
    isStoredKey: (v): v is CryptoKey => v instanceof CryptoKey,
  });
}

async function open(userKid: string, key: CryptoKey): Promise<void> {
  vault = new WorkerVault(userKid, key, localStorage);
  worker = await vault.load();
}

/** The session key and the connection, read once per page load. */
export function restorePayfit(): Promise<void> {
  restored ??= (async () => {
    const userKid = localStorage.getItem(USER_KID);
    if (userKid && !vault) {
      const key = await sessionKeys(userKid)
        .read()
        .catch(() => null);
      if (key) await open(userKid, key);
    }
    emit();
  })();
  return restored;
}

/** At sign-in: open (or create) the user's key with their unlocked RSA key, then the connection. */
export async function unlockPayfit(userKid: string, rsa: Cipher<string, string>): Promise<void> {
  localStorage.setItem(USER_KID, userKid);
  const key = await unlockTokenKey(userKid, rsa, localStorage, keyEntry(userKid));
  await sessionKeys(userKid)
    .createIfAbsent(key)
    .catch(() => undefined);
  await open(userKid, key);
  restored = Promise.resolve();
  emit();
}

/** At sign-out: forget the key and the connection in memory. What is sealed stays. */
export function lockPayfit(): void {
  vault = null;
  worker = null;
  lastUrl = null;
  restored = null;
  if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(SESSION_DB);
  emit();
}

/**
 * Checks the URL and the token against the worker (GET /people), then keeps
 * them sealed, the admin token too. The admin token is not checked: only a
 * change of the teams would, and connecting changes nothing.
 */
export async function connectPayfit(config: WorkerConfig): Promise<void> {
  await restorePayfit();
  if (!vault) throw new Error("Sign in to Core Nexus again to store the connection.");
  await fetchPeople(config);
  worker = { ...config };
  await vault.save(worker);
  emit();
}

/** Forgets the URL and the token; the URL stays in memory to prefill the next connection. */
export function disconnectPayfit(): void {
  lastUrl = worker?.workerUrl ?? lastUrl;
  vault?.clear();
  worker = null;
  emit();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** The connection's state, the session key read on first use. */
export function usePayfit(): WorkerSnapshot {
  useEffect(() => {
    void restorePayfit();
  }, []);
  return useSyncExternalStore(subscribe, () => snapshot);
}
