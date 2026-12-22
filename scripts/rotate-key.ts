import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { restoreMasterKey, rotateMasterKey } from "./lib/masterKey";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Retrouve `.datakey.local` avec le mot de passe d'un utilisateur. */
async function init() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const email = (await rl.question("Email : ")).trim();
    await restoreMasterKey(root, email, await rl.question("Mot de passe : "));
    console.log("Clé maître écrite dans .datakey.local");
  } finally {
    rl.close();
  }
}

async function rotate() {
  const { kid, files, users, backup } = await rotateMasterKey(root);
  console.log(`Rotation terminée : kid=${kid}`);
  console.log(`  ${files.length} fichier(s) rechiffré(s) : ${files.join(", ")}`);
  console.log(`  ${users} utilisateur(s) mis à jour`);
  console.log(`  ancienne clé gardée dans ${backup}`);
  console.log("\nEnsuite :");
  console.log("  1. npm run user verify : l'ouverture avec un mot de passe");
  console.log("  2. commiter public/data, puis déployer");
}

const handlers: Record<string, () => Promise<void>> = { init, rotate };
const handler = handlers[process.argv[2] ?? ""];

if (!handler) {
  console.log("Usage: tsx scripts/rotate-key.ts <init|rotate>");
  process.exit(1);
}

try {
  await handler();
} catch (e) {
  console.error(`Erreur : ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
