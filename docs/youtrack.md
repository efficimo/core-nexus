# YouTrack: the Directives page

The Directives page lists the user's YouTrack agile boards, favourites first.
Core Nexus talks to YouTrack straight from the browser, as a **public OAuth
client** (Authorization Code + PKCE S256). Nothing of YouTrack is set at
build time, no environment variable: the user gives the instance and the
client ID when connecting. Each instance to connect needs, once, from its
administrator: an OAuth client (1) and Resource Sharing for Core Nexus's
origins (2).

## 1. The OAuth client, in the instance's Hub

YouTrack's identity service is Hub, built in under `{instance}/hub`. In
YouTrack: *Administration → Server Settings → Services* (Hub's services),
*New service*:

| Setting | Value |
|---|---|
| Client ID | `core-nexus` |
| Base URL | `https://efficimo.github.io/core-nexus/` |
| Redirect URIs | `https://efficimo.github.io/core-nexus/youtrack/callback` and `http://localhost:5173/youtrack/callback` |
| Authorization Code | on, **Require PKCE** checked |
| Implicit, Client Credentials | off |
| Require user consent | checked: Hub shows a consent screen on the first connection |

The redirect URIs must match exactly, base path included: the app sends
`{origin}{BASE_URL}youtrack/callback` (Vite's base is `/core-nexus/` in
production, `/` in development). Add one per other origin.

The client also has a **secret** (the *Change* button): leave it unused. The
app never sends it, and it must never go into the front end, where anyone
could read it. Should Hub refuse the code exchange without it
(`invalid_client`), the page says so: the client then needs fixing, not the
app.

## 2. Resource Sharing (CORS)

*Administration → Global Settings → Resource Sharing*: add the origins
(scheme, host, port; no path):

- `https://efficimo.github.io`
- `http://localhost:5173`

This is YouTrack's own list, distinct from Hub's: Hub may already accept the
origin (it does once the client above declares it) while YouTrack's API still
answers without `Access-Control-Allow-Origin`. Without them, *Connect* stops
before leaving for Hub: the app first checks the instance with a public
`GET {instance}/api/config`; when that fails, it asks Hub too, and says
whether only YouTrack blocks the origin or the instance does not answer.

## 3. Connecting, in the app

*Directives → Connect YouTrack* opens a dialog with two modes.

**Form:**

- *YouTrack instance URL*: the address of the instance, as in the browser,
  e.g. `https://youtrack.example.com`, or `https://example.myjetbrains.com/youtrack`
  for YouTrack Cloud. https only (http on localhost); a trailing slash is
  removed; no query or fragment.
- *OAuth client ID*: the client's ID from step 1, `core-nexus`.

Both fields are prefilled with the user's last saved configuration (sealed
with their connection, see below), else empty, with placeholders showing the
format.

**JSON**, pasted:

```json
{
  "version": 1,
  "youtrackUrl": "https://youtrack.example.com",
  "clientId": "core-nexus"
}
```

`hubUrl` is optional, for a Hub that is not at `{youtrackUrl}/hub`. No other
field is accepted: a JSON with a token, a secret or anything else is refused,
field by field, since it would end up in the app's storage. Both modes go
through the same schema and normalisation.

Once connected, *Copy configuration* and *Download*
(`core-nexus-youtrack.json`) give that JSON back, to keep in a password vault
and paste on another machine. It holds configuration only.

The OAuth scope is YouTrack's service id in Hub; the app reads it, with Hub's
address, from the instance's `/api/config`, nothing to enter. That address,
relative (`/hub`) or absolute, must follow the rules of the instance URL
(https, or http on localhost); any other is refused before leaving.

## How the connection is kept

- The **access token** lives in memory only, refreshed before it expires and
  once more on a 401.
- The **connection** (instance URL, client ID, Hub, scope, refresh token:
  Hub issues one with `access_type=offline`) is stored in `localStorage`,
  encrypted (AES-GCM) by a key of the user's own, never the data's shared
  master key; the instance URL is not kept in clear either. That key is
  stored wrapped by the user's RSA key (RSA-OAEP over the key, never over the
  token), whose private half only the user's password unlocks at sign-in.
  Entries: `#core-nexus/youtrack/<user>/key` and
  `#core-nexus/youtrack/<user>/connection`, where `<user>` is a fingerprint
  of the user's RSA public key (SHA-256, 128 bits, base64url): their own,
  unlike the `kid` of `users.json`, which names the shared master key, and
  unchanged by a rotation of that key or a new password. PayFit's worker
  connection is kept the same way, by its own key (`src/integrations/session.ts`).
- Should the stored key no longer open at sign-in, it is replaced and the
  connection it sealed erased: the page then says to connect again.
- Between leaving for Hub and the callback, the instance, Hub, the PKCE
  verifier and the state wait in `sessionStorage`, erased on return.
- For the session, the unwrapped key (non-extractable) waits in IndexedDB
  (`core-nexus-session`), so a reload does not ask for the password again.
  **Log out** deletes it; the encrypted connection stays, and signing in
  again reconnects YouTrack without a new OAuth round.
- Each refresh token Hub hands back is re-encrypted over the old one. One that
  Hub refuses (expired, revoked) is dropped; the instance stays, so
  *Connect YouTrack* opens prefilled.
- **Several tabs** share the stored connection. One tab refreshes at a time
  (Web Locks), from the refresh token then stored. Disconnecting or logging
  out in one tab reaches the others (`storage` event); an answer still on its
  way when that happens is dropped.
- When connected, the page header offers **Reconnect** and **Disconnect
  YouTrack**; in error, Reconnect only.
- **Reconnect** drops the current connection (token, cache) and reopens the
  connection dialog, prefilled with that configuration, kept in memory for
  the dialog only. Cancelled, the user stays disconnected.
- **Disconnect YouTrack** asks for confirmation, then erases everything kept
  for the user: token, instance URL, client ID, a pending connection, and the
  cached YouTrack queries. The wrapped key stays (it holds nothing of
  YouTrack). The token is not revoked at Hub: we found no revocation endpoint
  for a public client, so no call is made; to cut it at the source, revoke it
  from the YouTrack profile. Keep the JSON in a vault before disconnecting.
- A session opened before this feature has no YouTrack key (it is unwrapped
  with the password at sign-in): the page then shows *Sign in again*.

## The page

- Top left, a selector of the user's **starred** boards (`favorite` on the
  agile); star a board in YouTrack to offer it here. The choice is in the URL
  (`/directives?board=<agile id>`), so a board can be bookmarked; the last one
  shown is kept in `localStorage` (`#core-nexus/youtrack/board`) and opens
  on the next visit.
- The board is shown as YouTrack shows it: its own query, its columns in
  their order (collapsed ones kept narrow), a row per swimlane (a story, or
  the cards without one). Each card links to its issue.
- Each swimlane is framed, its title on top: the story's id opens its
  dialog.
- A click on a card opens its issue in a dialog (description, story,
  subtasks, links, comments; the chosen fields on the right). A merge request
  URL shows as its number (`!13503`), linked, on cards and in the dialog.
- *Board settings* (a drawer), per board, kept in `localStorage` (field
  names only):
  - *Card fields* (`#core-nexus/youtrack/card-fields/<agile id>`): Type,
    Assignee and Merge request URL by default;
  - *Dialog fields* (`#core-nexus/youtrack/dialog-fields/<agile id>`): by
    default every field with a value but State and Type, which the dialog's
    header shows.
- *YouTrack settings* (a drawer): the instance, its configuration to copy or
  download, Reconnect, Disconnect.
- **Live**: the board follows YouTrack's own live events, the way YouTrack's
  UI does. `POST {instance}/api/agiles/{id}/sprints/current/sseSubscription`
  (Bearer token) gives a short-lived ticket; an `EventSource` on
  `{instance}/api/eventSourceBus?ticket=…` then streams the board's events (an
  EventSource cannot send an Authorization header: the ticket stands for it).
  Each sprint event (a card moved, added, removed, reordered, a swimlane
  changed) reloads the board, one reload per burst. The ticket is renewed
  when the stream drops or the pings stop (90 s). The page shows *Live*, or
  *Reconnecting*. Safety net: the board is also fetched every 60 s while the
  tab is visible, and when the window gets the focus back.
  This subscription is the only write Core Nexus makes to YouTrack; it
  changes no issue. Resource Sharing must allow POST too (it does by default
  once the origin is listed).

## Requests

Read only, apart from the live subscription above; each with an explicit `fields` list, each answer checked by Zod
(`src/integrations/youtrack`):

- `GET {instance}/api/agiles`: the boards, `favorite` being the current
  user's star;
- `GET {instance}/api/agiles/{id}/sprints/current/board`: the current
  sprint's board, columns, swimlanes and cards in one request.
