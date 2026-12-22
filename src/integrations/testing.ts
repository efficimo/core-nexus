import { RSAKeyPair } from "@efficimo/cipher";
import type { EntryStorage } from "./session";

/** Test doubles shared by the integrations' tests: a browser's storage, users, tabs. */

/** A Map with the Storage methods the integrations use. */
export function memoryStorage(): EntryStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

type User = Pick<RSAKeyPair, "publicKey"> & {
  locked: Awaited<ReturnType<RSAKeyPair["lockPrivateKey"]>>;
};

/** A user as users.json stores one: public key, private key locked by the password. */
export async function makeUser(password: string): Promise<User> {
  const pair = await RSAKeyPair.generate();
  return { publicKey: pair.publicKey, locked: await pair.lockPrivateKey(password) };
}

/** Sign-in: the RSA pair rebuilt from the public key, the private key unlocked by the password. */
export async function signIn(user: User, password: string): Promise<RSAKeyPair> {
  const pair = await RSAKeyPair.fromPublicKey(user.publicKey);
  await pair.unlockPrivateKey(user.locked, password);
  return pair;
}

/** Replaces a global for the tests of this file. */
export function stub(name: string, value: unknown): void {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

export type Tab<M> = M & {
  /** The `storage` event another tab's write gives this one. */
  hear(key: string | null, newValue: string | null): void;
};

let opened = 0;

/** A fresh instance of a module, as another tab would run it. */
export async function openTab<M extends object>(moduleUrl: string): Promise<Tab<M>> {
  const heard: ((e: unknown) => void)[] = [];
  stub("addEventListener", (_type: string, l: (e: unknown) => void) => heard.push(l));
  const module = (await import(`${moduleUrl}?tab=${opened++}`)) as M;
  return {
    ...module,
    hear: (key, newValue) => {
      for (const l of heard) l({ key, newValue });
    },
  };
}

/** A promise settled by hand, to hold an answer while something else happens. */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
