import type { Cipher } from "@efficimo/cipher";
import { useEffect, useSyncExternalStore } from "react";
import {
  dropSessionKeys,
  keepSessionKey,
  PAYFIT,
  readSessionKey,
  USER_ENTRY,
  unlockOrRenewTokenKey,
  watchOtherTabs,
} from "../session";
import { fetchPeople } from "./client";
import type { WorkerConfig } from "./config";
import { type StoredWorker, type WorkerVault, workerVault } from "./vault";

/**
 * The worker connection of the signed-in user, kept like the YouTrack one
 * (integrations/youtrack/store.ts):
 * - the URL and the token are given by the user when connecting, checked
 *   against the worker, then stored sealed by a key of the user's (vault.ts,
 *   session.ts);
 * - that key is opened at sign-in with the RSA key the password unlocks, and
 *   kept for the session in IndexedDB, non-extractable, so a reload does not
 *   ask for the password again; signing out deletes it, the sealed
 *   connection stays for the next sign-in;
 * - a disconnection or a sign-out in one tab reaches the others.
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

let userId: string | null = null;
let vault: WorkerVault | null = null;
let worker: StoredWorker | null = null;
let lastUrl: string | null = null;
let restored: Promise<void> | null = null;
/**
 * Which connection the state above belongs to: another number after each
 * sign-in, sign-out, disconnection. An operation reads it when it starts and
 * checks it after each await, so that it writes nothing into the next one.
 */
let generation = 0;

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

/** Forgets the user and all of theirs in memory; locked until a sign-in or a reload. */
function forget(): void {
  generation++;
  userId = null;
  vault = null;
  worker = null;
  lastUrl = null;
  restored = Promise.resolve();
  emit();
}

async function open(id: string, key: CryptoKey): Promise<void> {
  const gen = generation;
  const opened = workerVault(id, key, localStorage);
  const stored = await opened.load();
  if (gen !== generation) return;
  generation++;
  userId = id;
  vault = opened;
  worker = stored;
  emit();
}

/** The session key and the connection, read once per page load. */
export function restorePayfit(): Promise<void> {
  restored ??= (async () => {
    const gen = generation;
    const id = localStorage.getItem(USER_ENTRY);
    const key = id ? await readSessionKey(PAYFIT, id) : null;
    if (gen !== generation) return;
    // Read again: another tab may have signed out meanwhile.
    if (id && key && localStorage.getItem(USER_ENTRY) === id) await open(id, key);
    else emit();
  })();
  return restored;
}

/**
 * At sign-in: open (or create) the user's key with their unlocked RSA key,
 * then the connection. `id`: session.ts, userIdOf.
 */
export async function unlockPayfit(id: string, rsa: Cipher<string, string>): Promise<void> {
  forget();
  const gen = generation;
  localStorage.setItem(USER_ENTRY, id);
  const { key } = await unlockOrRenewTokenKey(PAYFIT, id, rsa, localStorage);
  if (gen !== generation) return;
  await keepSessionKey(PAYFIT, id, key);
  if (gen !== generation) {
    // Signed out meanwhile: the key just kept must not outlive the session.
    dropSessionKeys(PAYFIT);
    return;
  }
  await open(id, key);
}

/** At sign-out: forget the key and the connection in memory. What is sealed stays. */
export function lockPayfit(): void {
  forget();
  restored = null;
  localStorage.removeItem(USER_ENTRY);
  dropSessionKeys(PAYFIT);
}

/**
 * Checks the URL and the token against the worker (GET /people), then keeps
 * them sealed, the admin token too. The admin token is not checked: only a
 * change of the teams would, and connecting changes nothing.
 */
export async function connectPayfit(config: WorkerConfig): Promise<void> {
  await restorePayfit();
  if (!vault) throw new Error("Sign in to Core Nexus again to store the connection.");
  const gen = generation;
  const check = () => {
    if (gen !== generation) throw new Error("The session changed meanwhile: connect again.");
  };
  await fetchPeople(config);
  check();
  await vault.save(config, check);
  worker = { ...config };
  emit();
}

/** Forgets the URL and the token; the URL stays in memory to prefill the next connection. */
export function disconnectPayfit(): void {
  vault?.clear();
  dropConnection();
}

function dropConnection(): void {
  generation++;
  lastUrl = worker?.workerUrl ?? lastUrl;
  worker = null;
  emit();
}

/** Another tab wrote the connection: this one follows. */
async function followConnection(): Promise<void> {
  const gen = generation;
  const stored = (await vault?.load()) ?? null;
  if (gen !== generation) return;
  generation++;
  worker = stored;
  emit();
}

watchOtherTabs(PAYFIT, () => userId, {
  signOut: forget,
  disconnect: dropConnection,
  change: () => void followConnection(),
});

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** The connection's state now, outside React. */
export const payfitSnapshot = (): WorkerSnapshot => snapshot;

/** The connection's state, the session key read on first use. */
export function usePayfit(): WorkerSnapshot {
  useEffect(() => {
    void restorePayfit();
  }, []);
  return useSyncExternalStore(subscribe, payfitSnapshot);
}
