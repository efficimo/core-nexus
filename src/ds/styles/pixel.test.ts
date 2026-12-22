import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clipPath,
  clipVars,
  fitRadius,
  HATCH_TYPES,
  type HatchType,
  hatchLit,
  hatchTile,
  PIXEL_LIMITS,
  polygon,
  profile,
} from "./pixel";

/** The vertices of a polygon(), on an element `size` --px wide and tall. */
function vertices(css: string, size: number): [number, number][] {
  const coord = (s: string) => {
    const far = /^calc\(100% - (\d+) \* var\(--px\)\)$/.exec(s);
    if (far) return size - Number(far[1]);
    const near = /^calc\((\d+) \* var\(--px\)\)$/.exec(s);
    assert.ok(near, `unexpected length: ${s}`);
    return Number(near[1]);
  };
  const body = /^polygon\((.*)\)$/.exec(css)?.[1] ?? "";
  return body.split(", ").map((pt) => {
    const [x, y] = pt.split(/ (?=calc)/);
    return [coord(x ?? ""), coord(y ?? "")];
  });
}

test("polygon: the silhouette of radius 2, vertex by vertex", () => {
  assert.deepEqual(profile(2), [2, 1]);
  assert.deepEqual(vertices(polygon(2, 0), 20).slice(0, 5), [
    [0, 2],
    [1, 2],
    [1, 1],
    [2, 1],
    [2, 0],
  ]);
});

test("polygon: only right angles, closed, and its own mirror image", () => {
  for (let r = 1; r <= PIXEL_LIMITS.r[1]; r++) {
    for (const inset of [0, 1, 2]) {
      const size = 40;
      const pts = vertices(polygon(r, inset), size);
      pts.forEach(([x, y], i) => {
        const [nx, ny] = pts[(i + 1) % pts.length] ?? [Number.NaN, Number.NaN];
        assert.ok(x === nx || y === ny, `r ${r}: a slanted edge from ${x},${y}`);
        assert.ok(x >= inset && x <= size - inset, `r ${r}: ${x} is outside the inset`);
      });
      const keys = new Set(pts.map((p) => p.join()));
      for (const [x, y] of pts) {
        assert.ok(keys.has([size - x, y].join()), `r ${r}: not symmetrical left to right`);
        assert.ok(keys.has([x, size - y].join()), `r ${r}: not symmetrical top to bottom`);
      }
    }
  }
});

test("clipPath: a right angle is no polygon, the radius is bounded", () => {
  assert.equal(clipPath(0), "none");
  assert.equal(clipPath(0, 1), "inset(calc(1 * var(--px)))");
  assert.equal(clipPath(99), clipPath(PIXEL_LIMITS.r[1]));
  assert.equal(clipPath(-3), "none");
});

test("clipVars: one computation per radius, bounded like clipPath", () => {
  assert.equal(clipVars(3), clipVars(3));
  assert.equal(clipVars(99), clipVars(PIXEL_LIMITS.r[1]));
  assert.notEqual(clipVars(2), clipVars(3));
  assert.equal(clipVars(3)["--clip-out"], clipPath(3));
  assert.equal(clipVars(3)["--clip-in"], clipPath(3, 1));
});

test("fitRadius: each side keeps a straight pixel, stroke included", () => {
  assert.equal(fitRadius(undefined, 14, 1, 2), 2);
  assert.equal(fitRadius(6, 14, 1), 5);
  assert.equal(fitRadius(6, 5), 2);
  assert.equal(fitRadius(6, 1), 0);
  assert.equal(fitRadius(0, 14, 1, 4), 0);
  for (let h = 1; h <= 20; h++) {
    for (const inset of [0, 1]) {
      const r = fitRadius(6, h, inset);
      assert.ok(r === 0 || h - 2 * inset - 2 * r >= 1, `height ${h}, inset ${inset}: ${r}`);
    }
  }
});

test("hatchTile: the SVG lights the cells of hatchLit, and the tile joins itself", () => {
  for (const type of Object.keys(HATCH_TYPES) as HatchType[]) {
    for (const [n, w] of [
      [6, 1],
      [5, 2],
    ] as const) {
      const { svg, tile } = hatchTile(type, n, w);
      const lit = hatchLit(type, n, w);
      const drawn = new Set<string>();
      const runs = /<g[^>]*>(.*)<\/g>/.exec(svg)?.[1] ?? "";
      for (const m of runs.matchAll(/x="(\d+)" y="(\d+)" width="(\d+)" height="1"/g)) {
        for (let i = 0; i < Number(m[3]); i++) drawn.add(`${Number(m[1]) + i},${m[2]}`);
      }
      for (let y = 0; y < tile; y++) {
        for (let x = 0; x < tile; x++) {
          const at = `${type} ${n}/${w} at ${x},${y}`;
          assert.equal(drawn.has(`${x},${y}`), lit(x, y), at);
          assert.equal(lit(x + tile, y), lit(x, y), `${at}: seam on the right`);
          assert.equal(lit(x, y + tile), lit(x, y), `${at}: seam below`);
        }
      }
    }
  }
});

test("hatchTile: drawn in the given colours, without anti-aliasing", () => {
  const { svg } = hatchTile("diag", 6, 1, { ink: "#f2ead8", paper: "#1a1a1a" });
  assert.match(svg, /shape-rendering="crispEdges"/);
  assert.match(svg, /<rect width="6" height="6" fill="#f2ead8"\/>/);
  assert.match(svg, /<g fill="#1a1a1a">/);
});
