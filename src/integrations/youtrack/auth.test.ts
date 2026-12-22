import assert from "node:assert/strict";
import { test } from "node:test";
import {
  authorizeUrl,
  discover,
  exchangeCode,
  parseCallback,
  pkceChallenge,
  randomToken,
} from "./auth";

test("PKCE S256: the challenge of RFC 7636's example verifier", async () => {
  assert.equal(
    await pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
    "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
  );
});

test("verifiers: 43 base64url characters, never twice the same", () => {
  const a = randomToken();
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a, randomToken());
});

test("callback: the code when the state matches", () => {
  assert.deepEqual(parseCallback("?code=abc&state=s1", "s1"), { ok: true, code: "abc" });
});

test("callback: refused on a wrong or missing state, an error, no code", () => {
  assert.equal(parseCallback("?code=abc&state=other", "s1").ok, false);
  assert.equal(parseCallback("?code=abc&state=s1", null).ok, false);
  assert.deepEqual(parseCallback("?error=access_denied&error_description=Denied", "s1"), {
    ok: false,
    error: "Denied",
  });
  assert.equal(parseCallback("?state=s1", "s1").ok, false);
});

test("discovery: Hub's URL and the scope from /api/config; the authorize URL", async () => {
  const fakeFetch = (async () =>
    new Response(JSON.stringify({ ring: { url: "/hub", serviceId: "svc-1" } }))) as typeof fetch;
  const hub = await discover({ youtrackUrl: "https://yt.example", clientId: "c1" }, fakeFetch);
  assert.deepEqual(hub, { url: "https://yt.example/hub", scope: "svc-1" });
  const url = new URL(
    authorizeUrl(
      hub,
      {
        clientId: "c1",
        redirectUri: "http://localhost:5173/youtrack/callback",
      },
      { state: "s1", challenge: "ch" },
    ),
  );
  assert.equal(url.origin + url.pathname, "https://yt.example/hub/api/rest/oauth2/auth");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("scope"), "svc-1");
  assert.equal(url.searchParams.get("access_type"), "offline");
});

test("discovery: a given hubUrl wins; an instance that does not answer says so", async () => {
  const ok = (async () =>
    new Response(JSON.stringify({ ring: { url: "/hub", serviceId: "svc-1" } }))) as typeof fetch;
  const hub = await discover(
    { youtrackUrl: "https://yt.example", clientId: "c", hubUrl: "https://hub.example" },
    ok,
  );
  assert.equal(hub.url, "https://hub.example");
  const down = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  await assert.rejects(
    discover({ youtrackUrl: "https://yt.example", clientId: "c" }, down),
    /does not answer/,
  );
  // Hub answers, YouTrack's API does not: YouTrack's own Resource Sharing is missing.
  const hubOnly = (async (u: unknown) => {
    if (String(u).includes("/hub/")) return new Response("{}");
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  await assert.rejects(
    discover({ youtrackUrl: "https://yt.example", clientId: "c" }, hubOnly),
    /Hub accepts .*but YouTrack does not/,
  );
  const notYt = (async () => new Response("<html>", { status: 404 })) as typeof fetch;
  await assert.rejects(
    discover({ youtrackUrl: "https://yt.example", clientId: "c" }, notYt),
    /not a YouTrack/,
  );
});

test("discovery: Hub's address held to the rules of a typed one", async () => {
  const discoverHub = (ringUrl: string) =>
    discover({ youtrackUrl: "https://yt.example/youtrack", clientId: "c" }, (async () =>
      Response.json({ ring: { url: ringUrl, serviceId: "s" } })) as typeof fetch);
  assert.equal((await discoverHub("/hub/")).url, "https://yt.example/hub");
  assert.equal((await discoverHub("https://hub.example/")).url, "https://hub.example");
  assert.equal((await discoverHub("http://localhost:8080/hub")).url, "http://localhost:8080/hub");
  for (const bad of [
    "javascript:alert(1)//",
    "http://hub.example",
    "//u:p@hub.example",
    "/hub?next=x",
    "http://[",
  ]) {
    await assert.rejects(discoverHub(bad), /address for Hub that is refused/, bad);
  }
});

test("token: a client that wants its secret is reported, the secret never sent", async () => {
  let body = "";
  const refuse = (async (_u: unknown, init?: RequestInit) => {
    body = String(init?.body);
    return new Response(JSON.stringify({ error: "invalid_client" }), { status: 401 });
  }) as typeof fetch;
  await assert.rejects(
    exchangeCode(
      { url: "https://yt.example/hub", scope: "s" },
      { clientId: "core-nexus", redirectUri: "http://localhost:5173/youtrack/callback" },
      { code: "c", verifier: "v" },
      refuse,
    ),
    /without its secret/,
  );
  assert.ok(body.includes("client_id=core-nexus") && body.includes("code_verifier=v"));
  assert.ok(!body.includes("client_secret"));
});
