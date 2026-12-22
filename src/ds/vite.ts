import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { compileCursor, compileIcon } from "./components/icons/grid";

/**
 * The pixel grids compiled at build time. A `.txt` grid imported with
 * `?pixel` is an icon, `?pixel-cursor` a cursor: the module exports what
 * the screen draws (PixelIconDef, PixelCursorDef: sizes and SVG paths),
 * never the text. A faulty grid fails the build or the dev server, with its
 * file and its fault, instead of the page at startup. The import types are
 * in pixel-imports.d.ts. To add to every Vite config that builds the design
 * system (the app's, Storybook's).
 */
export function pixelGrids(): Plugin {
  const compilers: Record<string, (text: string) => unknown> = {
    pixel: compileIcon,
    "pixel-cursor": compileCursor,
  };
  return {
    name: "pixel-grids",
    enforce: "pre",
    load(id) {
      const q = id.indexOf("?");
      if (q < 0) return null;
      const compile = compilers[id.slice(q + 1)];
      if (!compile) return null;
      const file = id.slice(0, q);
      this.addWatchFile(file);
      try {
        return `export default ${JSON.stringify(compile(readFileSync(file, "utf8")))};`;
      } catch (e) {
        this.error(`${file}: ${e instanceof Error ? e.message : String(e)}`);
      }
    },
  };
}
