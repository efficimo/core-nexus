import { PHOSPHORS, type Phosphor, PixelStyleProvider } from "@core-nexus/ds";
import { LocalStorage } from "@efficimo/storage";
import { type ReactElement, type ReactNode, useLayoutEffect, useSyncExternalStore } from "react";
import { AppLoader } from "../components/brand/DuckLoader";
import { applyPhosphorLinks, PHOSPHOR_KEY } from "./phosphorBoot";

/**
 * The phosphor the user chose (white, green, amber, paper), kept in
 * localStorage, chosen in the Settings drawer of the top bar. index.html
 * applies it before the first render (phosphorBoot.ts).
 */
const KEY = PHOSPHOR_KEY;
const listeners = new Set<() => void>();

function isPhosphor(value: string | null): value is Phosphor {
  return value !== null && Object.hasOwn(PHOSPHORS, value);
}

export function getPhosphor(): Phosphor {
  const stored = LocalStorage.get(KEY);
  return isPhosphor(stored) ? stored : "white";
}

export function setPhosphor(phosphor: Phosphor): void {
  LocalStorage.set(KEY, phosphor);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The stored phosphor, and its setter. */
export function usePhosphor(): [Phosphor, (phosphor: Phosphor) => void] {
  return [useSyncExternalStore(subscribe, getPhosphor), setPhosphor];
}

/**
 * The application's pixel style: the default settings, in the stored
 * phosphor. Also keeps the browser chrome (meta theme-color) on the ground
 * colour of that phosphor, and the icons and the manifest in its colours.
 */
export function AppPixelStyle({ children }: { children: ReactNode }): ReactElement {
  const [phosphor] = usePhosphor();
  useLayoutEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", PHOSPHORS[phosphor].ink);
    // The tab icon, the home-screen icon and the manifest, in this phosphor.
    applyPhosphorLinks(document, phosphor);
  }, [phosphor]);
  // The duck is the app's loader: every <Loader /> of the DS draws it.
  return (
    <PixelStyleProvider style={{ phosphor }} loader={AppLoader}>
      {children}
    </PixelStyleProvider>
  );
}
