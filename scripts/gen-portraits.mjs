#!/usr/bin/env node
/**
 * The portraits of the squads page, from colour illustrations to the two
 * colours of the design system: each one becomes two small PNG masks in
 * src/squads/portraits, one cell per pixel, painted by Portrait.tsx in the
 * current phosphor:
 * - <id>.png, the lit cells: the light of the picture in an ordered 4 x 4
 *   dither (the grays are dithers, tokens.css);
 * - <id>-shape.png, the silhouette, painted in ink under it: the bust hides
 *   what is behind.
 * And halo.png, the dithered gradient behind every bust.
 *
 *   node scripts/gen-portraits.mjs <folder of the illustrations>
 *
 * The illustrations stay out of the repository. To add one: its file name,
 * and the outline of the bust in its own pixels, clockwise from the bottom
 * left. CROP suits those of 1254 x 1254 pixels framed like the first three;
 * another gives its own `crop`, 9 wide for 10 high, down to its bottom edge.
 * sharp comes with @vite-pwa/assets-generator.
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const OUT = join(SRC, "squads", "portraits");

/** The part of the illustration kept, and its size in cells. */
const CROP = { left: 190, top: 60, width: 864, height: 960 };
const W = 216;
const H = 240;

/** gain: what the light is multiplied by; gamma under 1 lifts the shadows. */
const PORTRAITS = {
  "samuel-joly": {
    file: "ChatGPT Image 29 mai 2026, 14_32_44.png",
    gain: 1.3,
    gamma: 0.85,
    outline:
      "120,1040 155,900 205,780 325,712 303,665 420,572 446,566 436,490 400,470 394,350 360,325 364,260 424,195 465,135 560,88 695,94 795,155 842,240 852,330 812,440 806,540 826,545 850,630 965,682 1098,775 1142,900 1156,1040",
  },
  "nicolas-couet": {
    file: "ChatGPT Image 29 mai 2026, 14_35_44.png",
    gain: 1.16,
    gamma: 0.95,
    outline:
      "140,1040 190,915 245,782 330,728 392,696 352,638 420,585 500,546 472,474 434,440 426,350 446,320 444,220 474,145 538,90 610,64 705,90 775,145 816,220 820,330 824,360 810,465 778,518 830,534 852,620 945,674 1035,742 1096,826 1132,1040",
  },
  "paul-mulin": {
    file: "ChatGPT Image 29 mai 2026, 14_39_04.png",
    gain: 1.35,
    gamma: 0.85,
    outline:
      "128,1040 192,865 296,794 378,756 366,722 416,655 486,606 466,560 414,500 404,440 340,360 354,290 378,210 412,165 455,120 560,80 685,72 785,104 836,146 866,196 900,260 894,355 856,430 840,515 804,566 834,604 860,694 1014,778 1138,874 1198,1040",
  },
  pixo: {
    file: "Gemini_Generated_Image_jgs74zjgs74zjgs7.png",
    crop: { left: 308, top: 0, width: 1524, height: 1693 },
    gain: 1.35,
    gamma: 1.6,
    outline:
      "313,1707 316,1579 345,1452 398,1357 466,1272 530,1219 594,1161 684,1118 737,1049 784,1034 731,996 694,954 689,912 694,890 673,869 676,827 705,790 673,758 657,731 657,610 670,530 705,509 716,424 742,371 806,318 901,270 975,249 1166,249 1251,286 1336,350 1389,445 1420,530 1431,572 1468,625 1468,742 1431,816 1415,933 1367,986 1405,1018 1410,1076 1463,1044 1516,991 1574,991 1643,1081 1670,1155 1696,1261 1749,1325 1791,1463 1829,1590 1829,1707",
  },
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const threshold = (x, y) => (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;

/** A mask: white, opaque where `lit` says so. */
async function writeMask(name, w, h, lit) {
  const data = Buffer.alloc(w * h * 4, 255);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) data[(y * w + x) * 4 + 3] = lit(x, y) ? 255 : 0;
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .png({ palette: true, colours: 2, dither: 0, compressionLevel: 9 })
    .toFile(join(OUT, name));
}

/** Even-odd test of a cell's centre against the outline. */
function inside(points, x, y) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

const source = process.argv[2];
if (!source) {
  console.error("Usage: node scripts/gen-portraits.mjs <folder of the illustrations>");
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

for (const [id, { file, crop = CROP, gain, gamma, outline }] of Object.entries(PORTRAITS)) {
  const { data, info } = await sharp(join(source, file))
    .extract(crop)
    .resize(W, H, { kernel: "lanczos3" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const points = outline.split(" ").map((p) => p.split(",").map(Number));
  const cell = crop.width / W;
  const shape = (x, y) =>
    inside(points, crop.left + (x + 0.5) * cell, crop.top + (y + 0.5) * cell);
  const light = (x, y) => {
    const i = (y * W + x) * info.channels;
    const l = (0.45 * data[i] + 0.45 * data[i + 1] + 0.1 * data[i + 2]) / 255;
    return Math.min(1, Math.max(0, (l - 0.05) * gain)) ** gamma;
  };
  await writeMask(`${id}.png`, W, H, (x, y) => shape(x, y) && light(x, y) > threshold(x, y));
  await writeMask(`${id}-shape.png`, W, H, shape);
}

// The halo: brightest around the shoulders, nothing left at the edges.
const [hw, hh] = [312, 240];
await writeMask("halo.png", hw, hh, (x, y) => {
  const d = Math.hypot((x - hw / 2) / (hw * 0.52), (y - hh * 0.62) / (hh * 0.66));
  return 0.42 * Math.max(0, 1 - d) > threshold(x, y);
});
console.log(`portraits: ${Object.keys(PORTRAITS).join(", ")}`);
