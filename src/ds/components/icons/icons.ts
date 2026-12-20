import { ICON_NAMES, type IconName } from "./iconNames";
import { type PixelIconDef, pixelIconText } from "./pixelIcon";

const FILES = import.meta.glob<string>("../../assets/icons/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});

function load(name: IconName): PixelIconDef {
  const text = FILES[`../../assets/icons/${name}.txt`];
  if (text === undefined) throw new Error(`pixel icon "${name}": no assets/icons/${name}.txt`);
  return pixelIconText(text);
}

/** Every icon of the design system, by name. */
export const ICONS: Readonly<Record<IconName, PixelIconDef>> = Object.fromEntries(
  ICON_NAMES.map((n) => [n, load(n)]),
) as Record<IconName, PixelIconDef>;
