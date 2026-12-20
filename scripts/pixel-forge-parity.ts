/**
 * Parity of the Pixel Forge exports with the logo scripts.
 *
 * usage : npm run forge:parity -- <logos dir>
 *
 * Copies the scripts (gen-80.py, gen-24.py) and their .txt sources into a
 * temporary folder, runs them there (nothing is written in the logos
 * folder), then compares their outputs with the forge's:
 * - the gen-80.py line (pixels, max radius, ring used);
 * - SVG: byte for byte;
 * - PNG: pixel for pixel (decoded), not byte for byte.
 * The k9s and .vox outputs of the scripts are not compared: the forge no
 * longer exports them.
 * Needs python3 with Pillow. Exits 1 on the first difference listed.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { avatarReport, gen80Line } from "../src/implants/pixel-forge/core/avatar";
import { toPng, toSvg } from "../src/implants/pixel-forge/core/export";
import type { Grid } from "../src/implants/pixel-forge/core/grid";
import { decodePng } from "../src/implants/pixel-forge/core/png";
import { parseTxt } from "../src/implants/pixel-forge/core/txt";

const logos = process.argv[2];
if (!logos || !existsSync(join(logos, "gen-80.py"))) {
  console.error("usage : npm run forge:parity -- <logos dir> (the folder of gen-80.py)");
  process.exit(2);
}

const GRIDS_80 = ["duck-80", "duck-80-moustache", "duck-80-barbe"].filter((n) =>
  existsSync(join(logos, `${n}.txt`)),
);
const GRIDS_24 = ["duck-24", "duck-24-prod", "duck-24-staging"].filter((n) =>
  existsSync(join(logos, `${n}.txt`)),
);

const work = mkdtempSync(join(tmpdir(), "pixel-forge-parity-"));
const failures: string[] = [];
let checks = 0;

function check(what: string, ok: boolean, detail = "") {
  checks++;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(what);
}

function py(...args: string[]): string {
  return execFileSync("python3", ["-I", ...args], { cwd: work, encoding: "utf8" });
}

function load(name: string): Grid {
  const r = parseTxt(readFileSync(join(work, `${name}.txt`), "utf8"));
  if (!r.ok) throw new Error(`${name}: ${r.error}`);
  return r.grid;
}

async function samePixels(name: string, ours: Uint8Array, theirs: string) {
  const a = await decodePng(ours);
  const b = await decodePng(readFileSync(join(work, theirs)));
  const sameSize = a.width === b.width && a.height === b.height;
  let diff = 0;
  if (sameSize) for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) diff++;
  check(
    `${name} ${theirs}`,
    sameSize && diff === 0,
    sameSize ? `${a.width} × ${a.height}, ${diff} channel bytes differ` : "size differs",
  );
}

try {
  for (const f of ["gen-80.py", "gen-24.py", ...[...GRIDS_80, ...GRIDS_24].map((n) => `${n}.txt`)]) {
    copyFileSync(join(logos, f), join(work, f));
  }

  for (const name of GRIDS_80) {
    const line = py("gen-80.py", name).trim();
    const g = load(name);
    check(`${name} gen-80 line`, gen80Line(name, avatarReport(g)) === line, line);
    check(`${name}.svg`, toSvg(g) === readFileSync(join(work, `${name}.svg`), "utf8"));
    await samePixels(name, await toPng(g, 10, "transparent"), `${name}.png`);
    await samePixels(name, await toPng(g, 10, "black"), `${name}-on-black.png`);
  }

  for (const name of GRIDS_24) {
    py("gen-24.py", name);
    const g = load(name);
    check(`${name}.svg`, toSvg(g) === readFileSync(join(work, `${name}.svg`), "utf8"));
    await samePixels(name, await toPng(g, 10, "transparent"), `${name}.png`);
    await samePixels(name, await toPng(g, 10, "black"), `${name}-on-black.png`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

console.log(`\n${checks - failures.length} / ${checks} identical`);
if (failures.length > 0) process.exit(1);
