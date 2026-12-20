import { createDoc, type ForgeDoc, type LayerId } from "./core/doc";
import type { FormatId } from "./core/formats";
import { parseTxt } from "./core/txt";
import duck24 from "./templates/duck-24.txt?raw";
import duck80 from "./templates/duck-80.txt?raw";

/**
 * The starting models: the 80 duck (avatar), the hand-drawn 24 duck, and
 * a blank grid of the current size. A duck goes on the base layer, locked,
 * and drawing starts on the accessory.
 */
export type TemplateId = "duck-80" | "duck-24" | "blank";

export const TEMPLATES: readonly { id: TemplateId; label: string }[] = [
  { id: "duck-80", label: "Duck 80" },
  { id: "duck-24", label: "Duck 24" },
  { id: "blank", label: "Blank" },
];

export type Start = { doc: ForgeDoc; format: FormatId; layer: LayerId; name: string };

function duck(text: string, format: FormatId, name: string): Start {
  const r = parseTxt(text);
  if (!r.ok) throw new Error(`Template ${name}: ${r.error}`);
  return { doc: createDoc(r.grid.w, r.grid.h, r.grid), format, layer: "accessory", name };
}

export function templateStart(id: TemplateId, w: number, h: number, format: FormatId): Start {
  if (id === "duck-80") return duck(duck80, "80", "duck-80-variant");
  if (id === "duck-24") return duck(duck24, "24", "duck-24-variant");
  return { doc: createDoc(w, h), format, layer: "base", name: "pixel-icon" };
}
