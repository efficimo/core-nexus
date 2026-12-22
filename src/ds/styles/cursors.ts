/**
 * The pixel cursors in the phosphor. Apart from pixel.ts: import.meta.glob
 * only exists under Vite, and pixel.ts stays importable by the tests.
 */
import { gridPath, type PixelCursor, pixelCursor } from "../components/icons/pixelIcon";
import { PHOSPHORS } from "./phosphors";

// The pixel cursors as text grids (assets/cursors/*.txt, read by
// pixelCursor(): `#` ink, `o` paper, `.` transparent, after a `hotspot x y`
// line). The SVG files next to them are drawn in white; another phosphor
// redraws them here.
const CURSOR_GRIDS = import.meta.glob<string>("../assets/cursors/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});

function cursorSvg(
  cursor: PixelCursor,
  colors: { ink: string; paper: string },
  scale: number,
): string {
  const { w, h } = cursor.ink;
  const layers = [
    [cursor.ink, colors.ink],
    [cursor.paper, colors.paper],
  ] as const;
  const paths = layers.map(([def, fill]) => `<path fill="${fill}" d="${gridPath(def.rows)}"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${paths.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Sets the --cursor-* tokens to cursors drawn in the phosphor, through a
 * style element: `:root:not(.cursor-system)` outside forced colors, so the
 * system cursors (Storybook switch, forced colors) still win. White: the
 * rule is removed, the SVG files of tokens.css serve.
 */
export function applyCursors(colors: { ink: string; paper: string }): void {
  if (typeof document === "undefined") return;
  const id = "pixel-cursors";
  let el = document.getElementById(id);
  if (colors === PHOSPHORS.white) {
    el?.remove();
    return;
  }
  const decls: string[] = [];
  for (const [path, text] of Object.entries(CURSOR_GRIDS)) {
    const name = path
      .split("/")
      .pop()
      ?.replace(/\.txt$/, "");
    if (!name) continue;
    const cursor = pixelCursor(text);
    const [x, y] = cursor.hotspot;
    decls.push(
      `--cursor-${name}: image-set(${cursorSvg(cursor, colors, 1)} 1x, ${cursorSvg(cursor, colors, 2)} 2x) ${x} ${y}, ${name};`,
    );
  }
  if (!el) {
    el = document.createElement("style");
    el.id = id;
    document.head.append(el);
  }
  el.textContent = `@media not (forced-colors: active) { :root:not(.cursor-system), :root:not(.cursor-system) [data-phosphor] { ${decls.join(" ")} } }`;
}
