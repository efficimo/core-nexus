import type { Cipher } from "@efficimo/cipher";
import { IndexedDbKeyStore } from "@efficimo/cipher/key-store/indexeddb";
import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import {
  authorizeUrl,
  discover,
  exchangeCode,
  parseCallback,
  pkceChallenge,
  randomToken,
  refreshTokens,
  TokenError,
} from "./auth";
import { type InstanceConfig, redirectUri } from "./config";
import type { TokenResponse } from "./schemas";
import { ConnectionVault, purgeConnection, type StoredConnection, unlockTokenKey } from "./vault";

/**
 * The YouTrack connection of the signed-in user.
 * - The instance (URL, client id) is given by the user when connecting.
 * - The access token lives in memory only.
 * - The connection (instance, Hub, scope, refresh token) is stored encrypted
 *   (vault.ts) by a key of the user's, opened at sign-in with the RSA key
 *   their password unlocks.
 * - That key, non-extractable, is kept for the session in IndexedDB (a
 *   CryptoKey survives it as is), so a reload does not ask for the password
 *   again, like the data key; signing out of the app deletes it. The
 *   encrypted connection stays: signing in again reconnects without OAuth.
 */

export type YouTrackStatus =
  /** Reading the session key and the connection. */
  | "loading"
  /** No key for this session (signed in before this feature): sign in again. */
  | "locked"
  | "disconnected"
  | "connected";

export type YouTrackSnapshot = {
  status: YouTrackStatus;
  /** The instance last used, to prefill the form and to export; null if none. */
  instance: InstanceConfig | null;
  /** The last failure (callback, revoked token), shown until the next attempt. */
  error: string | null;
};

const USER_KID = "#core-nexus/user-kid";
const SESSION_DB = "core-nexus-session";
/** Between leaving for Hub and the callback: PKCE verifier, state, instance, Hub. */
const PENDING = "#core-nexus/youtrack/pending";

const pendingSchema = z.object({
  state: z.string(),
  verifier: z.string(),
  youtrackUrl: z.string(),
  clientId: z.string(),
  hubUrl: z.string().optional(),
  hub: z.object({ url: z.string(), scope: z.string() }),
});

let kid: string | null = null;
let vault: ConnectionVault | null = null;
let connection: StoredConnection | null = null;
let access: { token: string; expiresAt: number } | null = null;
let error: string | null = null;
let restored: Promise<void> | null = null;
let refreshing: Promise<string> | null = null;

const listeners = new Set<() => void>();
let snapshot: YouTrackSnapshot = { status: "loading", instance: null, error: null };

function instanceOf(c: StoredConnection | null): InstanceConfig | null {
  if (!c) return null;
  return c.hubUrl
    ? { youtrackUrl: c.youtrackUrl, clientId: c.clientId, hubUrl: c.hubUrl }
    : { youtrackUrl: c.youtrackUrl, clientId: c.clientId };
}

function emit(status?: YouTrackStatus): void {
  snapshot = {
    status: status ?? (!vault ? "locked" : connection?.refreshToken ? "connected" : "disconnected"),
    instance: instanceOf(connection),
    error,
  };
  for (const l of listeners) l();
}

function sessionKeys(userKid: string): IndexedDbKeyStore<CryptoKey> {
  return new IndexedDbKeyStore<CryptoKey>({
    databaseName: SESSION_DB,
    objectStoreName: "youtrack",
    entryName: userKid,
    isStoredKey: (v): v is CryptoKey => v instanceof CryptoKey,
  });
}

async function open(userKid: string, key: CryptoKey): Promise<void> {
  kid = userKid;
  vault = new ConnectionVault(userKid, key, localStorage);
  connection = await vault.load();
}

/** The session key and the connection, read once per page load. */
export function restoreYouTrack(): Promise<void> {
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
export async function unlockYouTrack(userKid: string, rsa: Cipher<string, string>): Promise<void> {
  localStorage.setItem(USER_KID, userKid);
  const key = await unlockTokenKey(userKid, rsa, localStorage);
  await sessionKeys(userKid)
    .createIfAbsent(key)
    .catch(() => undefined);
  await open(userKid, key);
  restored = Promise.resolve();
  emit();
}

/** At sign-out: forget the key, the connection in memory, the access token. What is sealed stays. */
export function lockYouTrack(): void {
  kid = null;
  vault = null;
  connection = null;
  access = null;
  error = null;
  restored = null;
  localStorage.removeItem(USER_KID);
  if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(SESSION_DB);
  emit();
}

async function keep(t: TokenResponse): Promise<string> {
  access = { token: t.access_token, expiresAt: Date.now() + ((t.expires_in ?? 3600) - 30) * 1000 };
  // Hub may hand a new refresh token: re-encrypted and written over the old one.
  if (t.refresh_token && connection && vault) {
    connection = { ...connection, refreshToken: t.refresh_token };
    await vault.save(connection);
  }
  return t.access_token;
}

/**
 * Checks the instance (a public GET), then leaves for Hub's authorization
 * page. The instance, Hub, PKCE verifier and state wait in sessionStorage
 * for the callback. Throws, without leaving, when the instance does not answer.
 */
export async function connectYouTrack(config: InstanceConfig): Promise<void> {
  const hub = await discover(config);
  const verifier = randomToken();
  const state = randomToken();
  sessionStorage.setItem(PENDING, JSON.stringify({ state, verifier, ...config, hub }));
  error = null;
  location.assign(
    authorizeUrl(
      hub,
      { clientId: config.clientId, redirectUri: redirectUri() },
      { state, challenge: await pkceChallenge(verifier) },
    ),
  );
}

/** The callback: state checked, code exchanged at the instance's Hub, the pending entry erased. */
export async function completeYouTrackCallback(search: string): Promise<void> {
  const raw = sessionStorage.getItem(PENDING);
  sessionStorage.removeItem(PENDING);
  try {
    const pending = raw ? pendingSchema.safeParse(JSON.parse(raw)) : null;
    const cb = parseCallback(search, pending?.success ? pending.data.state : null);
    if (!cb.ok) throw new Error(cb.error);
    if (!pending?.success) throw new Error("The connection request was lost: start again.");
    await restoreYouTrack();
    if (!vault) throw new Error("Sign in to Core Nexus again to store the YouTrack connection.");
    const { youtrackUrl, clientId, hubUrl, hub, verifier } = pending.data;
    const tokens = await exchangeCode(
      hub,
      { clientId, redirectUri: redirectUri() },
      { code: cb.code, verifier },
    );
    if (!tokens.refresh_token) {
      throw new Error("Hub issued no refresh token: check that the client allows offline access.");
    }
    connection = { youtrackUrl, clientId, ...(hubUrl ? { hubUrl } : {}), hub };
    await keep(tokens);
    error = null;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  emit();
}

/**
 * Forgets everything: the access token, the sealed connection (refresh
 * token, instance, client id) and a pending connection. Hub is not told:
 * it offers no revocation endpoint to a public client that we could find;
 * the token can be revoked from the YouTrack profile.
 */
export function disconnectYouTrack(): void {
  if (kid) purgeConnection(kid, localStorage);
  sessionStorage.removeItem(PENDING);
  connection = null;
  access = null;
  error = null;
  emit();
}

/**
 * Reconnect: the current connection is erased like a disconnection, and its
 * configuration handed back, to prefill the dialog (kept in memory only).
 */
export function reconnectYouTrack(): InstanceConfig | null {
  const instance = instanceOf(connection);
  disconnectYouTrack();
  return instance;
}

/** A valid access token; `force` refreshes even a live one (after a 401). One refresh at a time. */
export async function accessToken(force = false): Promise<string> {
  if (!force && access && access.expiresAt > Date.now()) return access.token;
  refreshing ??= (async () => {
    const c = connection;
    if (!c?.refreshToken) {
      emit();
      throw new TokenError("No YouTrack connection.", true);
    }
    try {
      return await keep(await refreshTokens(c.hub, c.clientId, c.refreshToken));
    } catch (e) {
      if (e instanceof TokenError && e.revoked) {
        // The token is dead; the instance stays, to prefill the reconnection.
        connection = { ...c, refreshToken: undefined };
        await vault?.save(connection);
        access = null;
        error = "The YouTrack session has expired or was revoked: connect again.";
        emit();
      }
      throw e;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** The connected instance's URL. */
export function youtrackUrl(): string {
  if (!connection) throw new TokenError("No YouTrack connection.", true);
  return connection.youtrackUrl;
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** The connection's state, the session key read on first use. */
export function useYouTrack(): YouTrackSnapshot {
  useEffect(() => {
    void restoreYouTrack();
  }, []);
  return useSyncExternalStore(subscribe, () => snapshot);
}
