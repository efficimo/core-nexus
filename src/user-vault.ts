export type { Cipher, WrappedPrivateKey } from "@efficimo/cipher";
export { AESVault, FileCipher, RSAKeyPair } from "@efficimo/cipher";

import { type AESVault, RSAKeyPair } from "@efficimo/cipher";

export interface UserEntry {
  kid: string;
  publicKey: JsonWebKey;
  salt: string;
  iv: string;
  encryptedPrivateKey: string;
  wrappedMasterKey: string;
}

/** The user's RSA pair, its private key unlocked by the password. */
export async function unlockKeyPair(entry: UserEntry, password: string): Promise<RSAKeyPair> {
  const pair = await RSAKeyPair.fromPublicKey(entry.publicKey);
  await pair.unlockPrivateKey(
    { salt: entry.salt, iv: entry.iv, wrappedKey: entry.encryptedPrivateKey },
    password,
  );
  return pair;
}

export async function getVaultFromEntry(entry: UserEntry, password: string): Promise<AESVault> {
  return (await unlockKeyPair(entry, password)).unwrapKey(entry.wrappedMasterKey);
}
