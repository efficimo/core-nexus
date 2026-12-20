import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Test helper (Node only, never imported by the app): the reference grids,
 * copied from logos/ into ../templates.
 */
export function templateText(name: "duck-80" | "duck-24"): string {
  return readFileSync(fileURLToPath(new URL(`../templates/${name}.txt`, import.meta.url)), "utf8");
}
