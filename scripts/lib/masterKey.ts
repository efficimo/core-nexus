/**
 * La clé maître, côté scripts. Elle ne vit qu'à deux endroits : en clair dans
 * `.datakey.local` (ignoré par git), et dans `users.json`, enveloppée pour
 * chaque utilisateur par sa clé publique. Aucune copie sur GitHub : le dépôt
 * est public, et le mot de passe d'un utilisateur suffit à la retrouver.
 */
import { chmodSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { AESVault, FileCipher, RSAKeyPair } from "@efficimo/cipher";
import type { UserEntry } from "../../src/user-vault";

export type Users = Record<string, UserEntry>;

export function keyPaths(root: string) {
  const dataDir = resolve(root, "public/data");
  return {
    dataDir,
    key: resolve(root, ".datakey.local"),
    /** L'ancienne clé, gardée par `rotateMasterKey`. */
    backup: (kid: string) => resolve(root, `.datakey.${kid}.local`),
    users: resolve(dataDir, "users.json"),
    masterPub: resolve(dataDir, "master.pub.json"),
  };
}

export function findEncryptedFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) return findEncryptedFiles(full);
    return entry.name.endsWith(".json.enc") ? [full] : [];
  });
}

const readText = (file: string) => readFileSync(file, "utf-8").trim();
function writeSecret(file: string, key: string) {
  writeFileSync(file, `${key}\n`, { mode: 0o600 });
  chmodSync(file, 0o600); // `mode` ne vaut que pour un fichier créé
}
const writeJson = (file: string, value: unknown) =>
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

export function loadUsers(root: string): Users {
  const { users } = keyPaths(root);
  return existsSync(users) ? JSON.parse(readText(users)) : {};
}

function newKid(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(4))).toString("hex");
}

/**
 * Remplace la clé maître : rechiffre toutes les données et enveloppe la
 * nouvelle clé pour chaque utilisateur. Tout est préparé et relu en mémoire
 * avant la première écriture : un fichier illisible ou un utilisateur en
 * erreur arrête la rotation sans rien changer. L'ancienne clé est gardée à
 * côté, et la nouvelle est écrite avant les données : une coupure au milieu
 * laisse les deux clés sur le disque.
 */
export async function rotateMasterKey(root: string) {
  const paths = keyPaths(root);
  const oldKey = readText(paths.key);
  const oldFile = FileCipher.from(await AESVault.import(oldKey));
  const oldKid: string = JSON.parse(readText(paths.masterPub)).kid;
  const users = loadUsers(root);
  if (Object.keys(users).length === 0) {
    throw new Error("users.json est vide : personne ne pourrait ouvrir les données.");
  }

  const kid = newKid();
  const vault = await AESVault.generate();
  const newFile = FileCipher.from(vault);

  const files = new Map<string, string>();
  for (const file of findEncryptedFiles(paths.dataDir)) {
    const content = await oldFile.decrypt(readText(file)).catch(() => {
      throw new Error(`${relative(paths.dataDir, file)} : illisible avec la clé actuelle.`);
    });
    const encrypted = await newFile.encrypt(content);
    if ((await newFile.decrypt(encrypted)) !== content) {
      throw new Error(`${relative(paths.dataDir, file)} : relecture différente de l'original.`);
    }
    files.set(file, encrypted);
  }

  const rotated: Users = {};
  for (const [email, entry] of Object.entries(users)) {
    const pair = await RSAKeyPair.fromPublicKey(entry.publicKey);
    rotated[email] = { ...entry, kid, wrappedMasterKey: await pair.wrapKey(vault) };
  }

  writeSecret(paths.backup(oldKid), oldKey);
  writeSecret(paths.key, await vault.export());
  for (const [file, encrypted] of files) writeFileSync(file, `${encrypted}\n`);
  writeJson(paths.users, rotated);
  writeJson(paths.masterPub, { kid, created: new Date().toISOString() });

  return {
    kid,
    files: [...files.keys()].map((file) => relative(paths.dataDir, file)),
    users: Object.keys(rotated).length,
    backup: paths.backup(oldKid),
  };
}

/** Retrouve la clé maître avec le mot de passe d'un utilisateur, et l'écrit dans `.datakey.local`. */
export async function restoreMasterKey(root: string, email: string, password: string) {
  const entry = loadUsers(root)[email];
  if (!entry) throw new Error(`"${email}" introuvable dans users.json.`);
  const pair = await RSAKeyPair.fromPublicKey(entry.publicKey);
  await pair
    .unlockPrivateKey(
      { salt: entry.salt, iv: entry.iv, wrappedKey: entry.encryptedPrivateKey },
      password,
    )
    .catch(() => {
      throw new Error("Mot de passe incorrect.");
    });
  const vault = await pair.unwrapKey(entry.wrappedMasterKey);
  writeSecret(keyPaths(root).key, await vault.export());
}
