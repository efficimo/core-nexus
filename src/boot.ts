const BUILD_ID_KEY = "#core-nexus/build-id";
// Preferences that survive a new build (the rest of localStorage is cleared).
const KEPT_KEYS = ["#core-nexus/phosphor"];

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

export async function checkBuildVersion(): Promise<void> {
  const stored = localStorage.getItem(BUILD_ID_KEY);
  if (stored === __BUILD_ID__) return;

  await clearAllCaches();
  await unregisterServiceWorkers();
  const kept = KEPT_KEYS.map((key) => [key, localStorage.getItem(key)] as const);
  localStorage.clear();
  for (const [key, value] of kept) if (value !== null) localStorage.setItem(key, value);
  sessionStorage.clear();
  localStorage.setItem(BUILD_ID_KEY, __BUILD_ID__);
  window.location.reload();
}
