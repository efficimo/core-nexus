/**
 * Parity of the Pixel Forge exports with the logo scripts.
 *
 * usage : npm run forge:parity -- <logos dir>
 *
 * Copies the scripts (gen-80.py, gen-24.py, gen-vox.py) and their .txt
 * sources into a temporary folder, runs them there (nothing is written in
 * the logos folder), then compares their outputs with the forge's:
 * - SVG and k9s: byte for byte;
 * - PNG: pixel for pixel (decoded), not byte for byte;
 * - .vox: size, palette and the set of voxels (the script writes them in
 *   the order of a Python set).
 * Needs python3 with Pillow. Exits 1 on the first difference listed.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { avatarReport, gen80Line } from "../src/implants/pixel-forge/core/avatar";
import {
  decodeVox,
  encodeVox,
  toK9s,
  toPng,
  toSvg,
  toVoxModels,
} from "../src/implants/pixel-forge/core/export";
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
const VOX_DEPTHS = [4, 2];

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

function sameVox(name: string, ours: Uint8Array, theirs: string) {
  const a = decodeVox(ours);
  const b = decodeVox(readFileSync(join(work, theirs)));
  const key = (vs: readonly (readonly number[])[]) => vs.map((v) => v.join(",")).sort();
  const ok =
    a.size.join() === b.size.join() &&
    JSON.stringify(a.palette) === JSON.stringify(b.palette) &&
    JSON.stringify(key(a.voxels)) === JSON.stringify(key(b.voxels));
  check(`${name} ${theirs}`, ok, `${a.voxels.length} / ${b.voxels.length} voxels, ${a.size.join(" × ")}`);
}

try {
  for (const f of ["gen-80.py", "gen-24.py", "gen-vox.py", ...[...GRIDS_80, ...GRIDS_24].map((n) => `${n}.txt`)]) {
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
    for (const label of ["", "T E S T"]) {
      py("gen-24.py", name, ...(label ? [label] : []));
      const g = load(name);
      const k9s = toK9s(g, label);
      check(
        `${name}.k9s.txt${label ? ` (label "${label}")` : ""}`,
        k9s.text === readFileSync(join(work, `${name}.k9s.txt`), "utf8") && k9s.tooLong.length === 0,
      );
    }
    const g = load(name);
    check(`${name}.svg`, toSvg(g) === readFileSync(join(work, `${name}.svg`), "utf8"));
    await samePixels(name, await toPng(g, 10, "transparent"), `${name}.png`);
    await samePixels(name, await toPng(g, 10, "black"), `${name}-on-black.png`);
  }

  for (const depth of VOX_DEPTHS) {
    const name = "duck-80";
    py("gen-vox.py", name, String(depth));
    const models = toVoxModels(load(name), depth);
    if (!models) throw new Error("empty grid");
    sameVox(`${name} depth ${depth}`, encodeVox(models.contour), `${name}-contour.vox`);
    sameVox(`${name} depth ${depth}`, encodeVox(models.plein), `${name}-plein.vox`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

console.log(`\n${checks - failures.length} / ${checks} identical`);
if (failures.length > 0) process.exit(1);
