import type { Cipher } from "@efficimo/cipher";
import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { errorMessage } from "../../utils/errorMessage";
import {
  dropSessionKeys,
  exclusive,
  keepSessionKey,
  readSessionKey,
  USER_ENTRY,
  unlockOrRenewTokenKey,
  watchOtherTabs,
  YOUTRACK,
} from "../session";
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
import {
  type ConnectionVault,
  connectionVault,
  type StoredConnection,
  storedConnectionSchema,
} from "./vault";

/**
 * The YouTrack connection of the signed-in user.
 * - The instance (URL, client id) is given by the user when connecting.
 * - The access token lives in memory only.
 * - The connection (instance, Hub, scope, refresh token) is stored encrypted
 *   (vault.ts, session.ts) by a key of the user's, opened at sign-in with the RSA key
 *   their password unlocks.
 * - That key, non-extractable, is kept for the session in IndexedDB (a
 *   CryptoKey survives it as is), so a reload does not ask for the password
 *   again, like the data key; signing out of the app deletes it. The
 *   encrypted connection stays: signing in again reconnects without OAuth.
 * - Several tabs share the stored connection: a refresh is done by one tab at
 *   a time, from the token then stored; a disconnection or a sign-out in one
 *   reaches the others.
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

/** Between leaving for Hub and the callback: PKCE verifier, state, instance, Hub. */
const PENDING = "#core-nexus/youtrack/pending";

const pendingSchema = storedConnectionSchema
  .omit({ refreshToken: true })
  .extend({ state: z.string(), verifier: z.string() });

const REVOKED = "The YouTrack session has expired or was revoked: connect again.";

let userId: string | null = null;
let vault: ConnectionVault | null = null;
let connection: StoredConnection | null = null;
let access: { token: string; expiresAt: number } | null = null;
let error: string | null = null;
let restored: Promise<void> | null = null;
let refreshing: Promise<string> | null = null;
/**
 * Which connection the state above belongs to: another number after each
 * sign-in, sign-out, disconnection. An operation reads it when it starts and
 * checks it after each await, so that it writes nothing into the next one.
 */
let generation = 0;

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

function nextGeneration(): void {
  generation++;
  access = null;
  refreshing = null;
}

function assertCurrent(gen: number): void {
  if (gen !== generation) {
    throw new TokenError("The YouTrack connection was closed or replaced meanwhile.", false);
  }
}

/** Forgets the user and all of theirs in memory; locked until a sign-in or a reload. */
function forget(): void {
  nextGeneration();
  userId = null;
  vault = null;
  connection = null;
  error = null;
  restored = Promise.resolve();
  emit();
}

async function open(id: string, key: CryptoKey): Promise<void> {
  const gen = generation;
  const opened = connectionVault(id, key, localStorage);
  const stored = await opened.load();
  if (gen !== generation) return;
  nextGeneration();
  userId = id;
  vault = opened;
  connection = stored;
  emit();
}

/** The session key and the connection, read once per page load. */
export function restoreYouTrack(): Promise<void> {
  restored ??= (async () => {
    const gen = generation;
    const id = localStorage.getItem(USER_ENTRY);
    const key = id ? await readSessionKey(YOUTRACK, id) : null;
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
export async function unlockYouTrack(id: string, rsa: Cipher<string, string>): Promise<void> {
  forget();
  const gen = generation;
  localStorage.setItem(USER_ENTRY, id);
  const { key, lost } = await unlockOrRenewTokenKey(YOUTRACK, id, rsa, localStorage);
  if (gen !== generation) return;
  await keepSessionKey(YOUTRACK, id, key);
  if (gen !== generation) {
    // Signed out meanwhile: the key just kept must not outlive the session.
    dropSessionKeys(YOUTRACK);
    return;
  }
  if (lost) error = "The saved YouTrack connection could not be opened: connect again.";
  await open(id, key);
}

/** At sign-out: forget the key, the connection in memory, the access token. What is sealed stays. */
export function lockYouTrack(): void {
  forget();
  restored = null;
  localStorage.removeItem(USER_ENTRY);
  dropSessionKeys(YOUTRACK);
}

/**
 * Takes the tokens Hub gave for `from`. `check` throws when the connection is
 * no longer the one they were asked for: nothing is kept then.
 */
async function keep(
  t: TokenResponse,
  from: StoredConnection,
  to: ConnectionVault,
  check: () => void,
): Promise<string> {
  check();
  connection = { ...from, refreshToken: t.refresh_token ?? from.refreshToken };
  access = { token: t.access_token, expiresAt: Date.now() + ((t.expires_in ?? 3600) - 30) * 1000 };
  // Hub may hand a new refresh token: re-encrypted and written over the old one.
  if (t.refresh_token) await to.save(connection, check);
  return t.access_token;
}

/**
 * Checks the instance (a public GET), then leaves for Hub's authorization
 * page. The instance, Hub, PKCE verifier and state wait in sessionStorage
 * for the callback. Throws, without leaving, when the instance does not answer.
 */
export async function connectYouTrack(config: InstanceConfig): Promise<void> {
  const gen = generation;
  const hub = await discover(config);
  const verifier = randomToken();
  const state = randomToken();
  const challenge = await pkceChallenge(verifier);
  assertCurrent(gen);
  sessionStorage.setItem(PENDING, JSON.stringify({ state, verifier, ...config, hub }));
  error = null;
  location.assign(
    authorizeUrl(
      hub,
      { clientId: config.clientId, redirectUri: redirectUri() },
      { state, challenge },
    ),
  );
}

/** The callback: state checked, code exchanged at the instance's Hub, the pending entry erased. */
export async function completeYouTrackCallback(search: string): Promise<void> {
  const raw = sessionStorage.getItem(PENDING);
  sessionStorage.removeItem(PENDING);
  await restoreYouTrack();
  const gen = generation;
  const to = vault;
  try {
    const pending = raw ? pendingSchema.safeParse(JSON.parse(raw)) : null;
    const cb = parseCallback(search, pending?.success ? pending.data.state : null);
    if (!cb.ok) throw new Error(cb.error);
    if (!pending?.success) throw new Error("The connection request was lost: start again.");
    if (!to) throw new Error("Sign in to Core Nexus again to store the YouTrack connection.");
    const { youtrackUrl, clientId, hubUrl, hub, verifier } = pending.data;
    const tokens = await exchangeCode(
      hub,
      { clientId, redirectUri: redirectUri() },
      { code: cb.code, verifier },
    );
    if (!tokens.refresh_token) {
      throw new Error("Hub issued no refresh token: check that the client allows offline access.");
    }
    const made = { youtrackUrl, clientId, ...(hubUrl ? { hubUrl } : {}), hub };
    // Not while another tab refreshes the connection this one replaces.
    await exclusive(refreshLock(), () => keep(tokens, made, to, () => assertCurrent(gen)));
    error = null;
  } catch (e) {
    // Signed out or disconnected meanwhile: not a failure to show.
    if (gen !== generation) return;
    error = errorMessage(e);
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
  vault?.clear();
  sessionStorage.removeItem(PENDING);
  dropConnection();
}

function dropConnection(): void {
  nextGeneration();
  connection = null;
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
  if (!refreshing) {
    const run: Promise<string> = refresh().finally(() => {
      if (refreshing === run) refreshing = null;
    });
    refreshing = run;
  }
  return refreshing;
}

const refreshLock = () => `core-nexus/youtrack/${userId}/refresh`;

/**
 * One refresh, alone among the tabs: Hub may replace the refresh token each
 * time, so it starts from the one stored, not from the one in memory.
 */
async function refresh(): Promise<string> {
  const gen = generation;
  const from = vault;
  if (!from) throw new TokenError("No YouTrack connection.", true);
  // Another tab may have disconnected without this one knowing yet.
  const check = () => {
    assertCurrent(gen);
    if (!from.exists()) throw new TokenError("YouTrack was disconnected.", false);
  };
  return exclusive(refreshLock(), async () => {
    assertCurrent(gen);
    const stored = await from.load();
    assertCurrent(gen);
    connection = stored;
    // Refused or expired, and maybe not of the connection just read.
    access = null;
    if (!stored?.refreshToken) {
      emit();
      throw new TokenError("No YouTrack connection.", true);
    }
    let tokens: TokenResponse;
    try {
      tokens = await refreshTokens(stored.hub, stored.clientId, stored.refreshToken);
    } catch (e) {
      if (e instanceof TokenError && e.revoked) await markRevoked(stored, from, check);
      throw e;
    }
    return keep(tokens, stored, from, check);
  });
}

/** Hub refused the token of `refused`: it is dropped, the instance stays, to prefill the reconnection. */
async function markRevoked(
  refused: StoredConnection,
  from: ConnectionVault,
  check: () => void,
): Promise<void> {
  const stored = await from.load();
  check();
  if (stored?.refreshToken !== refused.refreshToken) {
    // Without Web Locks, another tab may have renewed it: only the old one is dead.
    throw new TokenError("The YouTrack session was renewed in another tab: try again.", false);
  }
  connection = { ...refused, refreshToken: undefined };
  error = REVOKED;
  emit();
  await from.save(connection, check);
}

const sameInstance = (a: StoredConnection, b: StoredConnection): boolean =>
  a.youtrackUrl === b.youtrackUrl && a.hub.url === b.hub.url && a.clientId === b.clientId;

/** Another tab wrote the connection: this one follows. */
async function followConnection(): Promise<void> {
  const gen = generation;
  const stored = (await vault?.load()) ?? null;
  if (gen !== generation) return;
  // Renewed only: the access token here is still good. Anything else starts afresh.
  const renewed =
    stored?.refreshToken && connection?.refreshToken && sameInstance(stored, connection);
  if (!renewed) {
    nextGeneration();
    error = stored && !stored.refreshToken ? REVOKED : null;
  }
  connection = stored;
  emit();
}

watchOtherTabs(YOUTRACK, () => userId, {
  signOut: forget,
  disconnect: dropConnection,
  change: () => void followConnection(),
});

/** The connected instance's URL. */
export function youtrackUrl(): string {
  if (!connection) throw new TokenError("No YouTrack connection.", true);
  return connection.youtrackUrl;
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** The connection's state now, outside React. */
export const youtrackSnapshot = (): YouTrackSnapshot => snapshot;

/** The connection's state, the session key read on first use. */
export function useYouTrack(): YouTrackSnapshot {
  useEffect(() => {
    void restoreYouTrack();
  }, []);
  return useSyncExternalStore(subscribe, youtrackSnapshot);
}
