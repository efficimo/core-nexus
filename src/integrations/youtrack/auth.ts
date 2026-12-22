import { type InstanceConfig, instanceUrlSchema } from "./config";
import { frontendConfigSchema, type TokenResponse, tokenResponseSchema } from "./schemas";

/**
 * OAuth 2 with Hub, YouTrack's identity service: Authorization Code with
 * PKCE (S256), public client: the client's secret is never sent. Endpoints
 * {hub}/api/rest/oauth2/auth and /token; {hub} is the config's hubUrl, else
 * the one {youtrack}/api/config gives (the built-in {youtrack}/hub), read
 * with the scope, YouTrack's service id in Hub.
 */

type Fetch = typeof fetch;

/* ── PKCE ─────────────────────────────────────────────────────────────── */

function base64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** A random string for PKCE or state: 32 bytes, base64url (43 characters). */
export function randomToken(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

/** The S256 challenge of a verifier (RFC 7636, section 4.2). */
export async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

/* ── Hub's address and the scope ──────────────────────────────────────── */

export type Hub = { url: string; scope: string };

/** The instance could not be reached: down, wrong URL, or CORS. */
export class InstanceError extends Error {}

/**
 * Checks the instance before leaving for Hub (a public GET, no token) and
 * reads Hub's address and the scope from it.
 */
export async function discover(config: InstanceConfig, fetchFn: Fetch = fetch): Promise<Hub> {
  let res: Response;
  try {
    res = await fetchFn(`${config.youtrackUrl}/api/config?fields=ring(url,serviceId)`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    // No answer that the browser may read: unreachable, or CORS. Hub tells which.
    const hubUrl = config.hubUrl ?? `${config.youtrackUrl}/hub`;
    const hubAnswers = await fetchFn(`${hubUrl}/api/rest/settings/public?fields=id`, {
      headers: { Accept: "application/json" },
    }).then(
      (r) => r.ok,
      () => false,
    );
    throw new InstanceError(
      hubAnswers
        ? `Hub accepts ${originOf()}, but YouTrack does not: add it in YouTrack, Administration → Global Settings → Resource Sharing (YouTrack's own list, not Hub's).`
        : `${config.youtrackUrl} does not answer, or blocks ${originOf()}: check the URL, then add the origin to YouTrack's Resource Sharing.`,
    );
  }
  if (!res.ok) {
    throw new InstanceError(
      `${config.youtrackUrl} is not a YouTrack instance (HTTP ${res.status} on /api/config).`,
    );
  }
  const parsed = frontendConfigSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) {
    throw new InstanceError(
      `${config.youtrackUrl} is not a YouTrack instance (unexpected /api/config).`,
    );
  }
  const { ring } = parsed.data;
  return { url: config.hubUrl ?? hubAddress(ring.url, config), scope: ring.serviceId };
}

/**
 * Hub's address as the instance gives it, relative ("/hub") or absolute, held
 * to the rules of the one a user types: the page goes there, then sends it
 * the authorization code and the refresh token.
 */
function hubAddress(ringUrl: string, { youtrackUrl }: InstanceConfig): string {
  const base = `${youtrackUrl}/`;
  const url = instanceUrlSchema.safeParse(
    URL.canParse(ringUrl, base) ? new URL(ringUrl, base).href : ringUrl,
  );
  if (!url.success) {
    const why = url.error.issues.map((i) => i.message).join(" ");
    throw new InstanceError(`${youtrackUrl} gives an address for Hub that is refused: ${why}`);
  }
  return url.data;
}

function originOf(): string {
  return typeof location === "undefined" ? "this origin" : location.origin;
}

/** The OAuth client: its id and the exact callback URL declared for it. */
export type Client = { clientId: string; redirectUri: string };

/* ── Authorization request and callback ───────────────────────────────── */

export function authorizeUrl(
  hub: Hub,
  config: Client,
  p: { state: string; challenge: string },
): string {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: hub.scope,
    state: p.state,
    code_challenge: p.challenge,
    code_challenge_method: "S256",
    // Hub issues a refresh token only for offline access.
    access_type: "offline",
    request_credentials: "default",
  });
  return `${hub.url}/api/rest/oauth2/auth?${q}`;
}

export type Callback = { ok: true; code: string } | { ok: false; error: string };

/** The callback's query, checked against the state saved before leaving. */
export function parseCallback(search: string, expectedState: string | null): Callback {
  const q = new URLSearchParams(search);
  const error = q.get("error");
  if (error) return { ok: false, error: q.get("error_description") ?? error };
  const code = q.get("code");
  const state = q.get("state");
  if (!code) return { ok: false, error: "The callback carries no authorization code." };
  if (!expectedState || state !== expectedState) {
    return { ok: false, error: "The callback's state does not match: request refused." };
  }
  return { ok: true, code };
}

/* ── Token endpoint ───────────────────────────────────────────────────── */

export class TokenError extends Error {
  /** invalid_grant and the like: the refresh token is dead, reconnecting is the way out. */
  readonly revoked: boolean;
  constructor(message: string, revoked: boolean) {
    super(message);
    this.revoked = revoked;
  }
}

/** A refresh holds a lock the other tabs wait for: Hub not answering must not keep it. */
const TOKEN_TIMEOUT_MS = 30_000;

async function tokenRequest(
  hub: Hub,
  body: Record<string, string>,
  fetchFn: Fetch,
): Promise<TokenResponse> {
  const res = await fetchFn(`${hub.url}/api/rest/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    const code = typeof detail?.error === "string" ? detail.error : `HTTP ${res.status}`;
    if (code === "invalid_client" || code === "unauthorized_client") {
      // The client wants its secret: never in the front end. PKCE must do.
      throw new TokenError(
        `Hub refused the client without its secret (${code}). The secret must not go into the app: check that the client accepts Authorization Code with PKCE.`,
        true,
      );
    }
    throw new TokenError(
      `Hub refused the token request (${code}).`,
      res.status === 400 || res.status === 401,
    );
  }
  const parsed = tokenResponseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new TokenError("Hub's answer holds no token.", false);
  return parsed.data;
}

export function exchangeCode(
  hub: Hub,
  config: Client,
  p: { code: string; verifier: string },
  fetchFn: Fetch = fetch,
): Promise<TokenResponse> {
  return tokenRequest(
    hub,
    {
      grant_type: "authorization_code",
      code: p.code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      code_verifier: p.verifier,
    },
    fetchFn,
  );
}

export function refreshTokens(
  hub: Hub,
  clientId: string,
  refreshToken: string,
  fetchFn: Fetch = fetch,
): Promise<TokenResponse> {
  return tokenRequest(
    hub,
    {
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
      scope: hub.scope,
    },
    fetchFn,
  );
}
