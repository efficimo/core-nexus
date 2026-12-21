import { pruneStorage } from "./storage/sections";

const BUILD_ID_KEY = "#core-nexus/build-id";
/**
 * The session keys of the integrations (integrations/{youtrack,payfit}/store.ts),
 * deleted like at sign-out: a new build signs out, and the next sign-in
 * opens them again from what localStorage kept.
 */
const SESSION_DATABASES = ["core-nexus-session", "core-nexus-session-payfit"];

async function clearAllCaches(): Promise<void> {
  if (!("caches" in window)) return;
  const keys = await caches.keys();
  await Promise.all(keys.map((k) => caches.delete(k)));
}

async function unregisterServiceWorkers(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((r) => r.unregister()));
}

/**
 * On a new build: caches, service workers and session gone (sign in
 * again), localStorage kept section by section, migrated to the new
 * format where it changed (storage/sections.ts), then a reload on the new
 * code.
 */
export async function checkBuildVersion(): Promise<void> {
  const stored = localStorage.getItem(BUILD_ID_KEY);
  if (stored === __BUILD_ID__) return;

  await clearAllCaches();
  await unregisterServiceWorkers();
  if (typeof indexedDB !== "undefined") {
    for (const name of SESSION_DATABASES) indexedDB.deleteDatabase(name);
  }
  const { migrated, erased } = pruneStorage(localStorage);
  if (migrated.length > 0) console.info("New build: storage migrated for", migrated.join(", "));
  if (erased.length > 0) console.info("New build: storage reset for", erased.join(", "));
  sessionStorage.clear();
  localStorage.setItem(BUILD_ID_KEY, __BUILD_ID__);
  window.location.reload();
}
