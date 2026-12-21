import type { PixelIconDef } from "./grid";
import { ICON_NAMES, type IconName } from "./iconNames";

// Compiled at build time (`?pixel`, vite.ts): a faulty grid fails the build.
const FILES = import.meta.glob<PixelIconDef>("../../assets/icons/*.txt", {
  query: "?pixel",
  import: "default",
  eager: true,
});

function load(name: IconName): PixelIconDef {
  const def = FILES[`../../assets/icons/${name}.txt`];
  if (def === undefined) throw new Error(`pixel icon "${name}": no assets/icons/${name}.txt`);
  return def;
}

/** Every icon of the design system, by name. */
export const ICONS: Readonly<Record<IconName, PixelIconDef>> = Object.fromEntries(
  ICON_NAMES.map((n) => [n, load(n)]),
) as Record<IconName, PixelIconDef>;
