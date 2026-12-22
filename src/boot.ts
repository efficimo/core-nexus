import { clearAppKeys, pruneStorage } from "./storage/sections";

const BUILD_ID_KEY = "#core-nexus/build-id";
/** The build whose code already reloaded this tab for a missing chunk. */
const RELOADED_KEY = "#core-nexus/reloaded-build";
/** The runtime cache of data/ (vite.config.ts, runtimeCaching). */
const DATA_CACHE = "nexus-data";
/**
 * The session keys of the integrations (integrations/{youtrack,payfit}/store.ts),
 * deleted like at sign-out: a new build signs out, and the next sign-in
 * opens them again from what localStorage kept.
 */
const SESSION_DATABASES = ["core-nexus-session", "core-nexus-session-payfit"];

/** Whether data/ was cached; false too where the browser refuses the Cache API. */
async function hasDataCache(): Promise<boolean> {
  try {
    return await caches.has(DATA_CACHE);
  } catch {
    return false;
  }
}

/** Whether the server answers. A HEAD: the service worker only answers GET from its cache. */
async function isServerReachable(baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}data/users.json`, {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function deleteSessionDatabases(): void {
  try {
    for (const name of SESSION_DATABASES) indexedDB.deleteDatabase(name);
  } catch (e) {
    console.warn("New build: session keys not deleted", e);
  }
}

/**
 * On a new build: cached data and session gone (sign in again),
 * localStorage kept section by section, migrated to the new format where it
 * changed (storage/sections.ts). Only what belongs to the app is touched:
 * the origin is shared.
 *
 * The service worker and its precache stay: they already hold this build
 * (the code running here comes from them), and they open the app offline.
 * The data is cached for 30 days, so it is this purge that refreshes it.
 * With the server out of reach it is put off, for signing in needs
 * data/users.json: the build is then recorded as pending, and the whole
 * cleanup runs again on the first start that reaches the server (the data
 * may have a new key by then, which only a new sign-in opens).
 *
 * Never rejects: the app starts whatever the storage does.
 */
export async function checkBuildVersion(baseUrl: string): Promise<void> {
  const pending = `${__BUILD_ID__}:data-pending`;
  try {
    const stored = localStorage.getItem(BUILD_ID_KEY);
    if (stored === __BUILD_ID__) return;

    const cached = await hasDataCache();
    const refresh = !cached || (await isServerReachable(baseUrl));
    if (stored === pending && !refresh) return;

    if (cached && refresh) await caches.delete(DATA_CACHE);
    deleteSessionDatabases();
    const { migrated, erased } = pruneStorage(localStorage);
    if (migrated.length > 0) console.info("New build: storage migrated for", migrated.join(", "));
    if (erased.length > 0) console.info("New build: storage reset for", erased.join(", "));
    clearAppKeys(sessionStorage);
    localStorage.setItem(BUILD_ID_KEY, refresh ? __BUILD_ID__ : pending);
  } catch (e) {
    console.error("New build: cleanup failed, tried again on the next start", e);
  }
}

/**
 * A chunk that no longer loads: the page is older than the deployed build,
 * and a reload brings the new one. Once per build and per tab: when the
 * same build comes back, the chunk is really missing and the route's error
 * shows. Without sessionStorage nothing can stop a loop: no reload.
 */
export function reloadForMissingChunk(): void {
  try {
    if (sessionStorage.getItem(RELOADED_KEY) === __BUILD_ID__) return;
    sessionStorage.setItem(RELOADED_KEY, __BUILD_ID__);
  } catch {
    return;
  }
  window.location.reload();
}
