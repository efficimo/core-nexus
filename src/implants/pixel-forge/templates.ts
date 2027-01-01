import bastion from "../../components/icons/emblems/bastion.txt?raw";
import compass from "../../components/icons/emblems/compass.txt?raw";
import prime from "../../components/icons/emblems/nexus-prime.txt?raw";
import plan from "../../components/icons/emblems/plan.txt?raw";
import { createDoc, type ForgeDoc, type LayerId } from "./core/doc";
import type { FormatId } from "./core/formats";
import { parseTxt } from "./core/txt";
import duck24 from "./templates/duck-24.txt?raw";
import duck80 from "./templates/duck-80.txt?raw";

/** The emblems of the lore (components/icons/emblems), as they are in the app. */
const EMBLEMS = {
  "nexus-prime": { label: "Nexus Prime", text: prime },
  plan: { label: "Plan", text: plan },
  bastion: { label: "Bastion", text: bastion },
  compass: { label: "Compass", text: compass },
} as const satisfies Record<string, { label: string; text: string }>;
type EmblemId = keyof typeof EMBLEMS;

/**
 * The starting models: the 80 duck (avatar), the hand-drawn 24 duck,
 * the emblems, and a blank grid of the current size. A duck goes on the base
 * layer, locked, and drawing starts on the accessory; an emblem is redrawn
 * itself, on the base layer, unlocked.
 */
export type TemplateId = "duck-80" | "duck-24" | EmblemId | "blank";

export const TEMPLATES: readonly { id: TemplateId; label: string }[] = [
  { id: "duck-80", label: "Duck 80" },
  { id: "duck-24", label: "Duck 24" },
  ...(Object.keys(EMBLEMS) as EmblemId[]).map((id) => ({ id, label: EMBLEMS[id].label })),
  { id: "blank", label: "Blank" },
];

export type Start = { doc: ForgeDoc; format: FormatId; layer: LayerId; name: string };

function model(text: string, format: FormatId, name: string, layer: LayerId): Start {
  const r = parseTxt(text);
  if (!r.ok) throw new Error(`Template ${name}: ${r.error}`);
  // Drawn on its base, it starts unlocked; under an accessory, locked.
  const doc = { ...createDoc(r.grid.w, r.grid.h, r.grid), baseLocked: layer !== "base" };
  return { doc, format, layer, name };
}

export function templateStart(id: TemplateId, w: number, h: number, format: FormatId): Start {
  if (id === "duck-80") return model(duck80, "80", "duck-80-variant", "accessory");
  if (id === "duck-24") return model(duck24, "24", "duck-24-variant", "accessory");
  if (id !== "blank") return model(EMBLEMS[id].text, "46", id, "base");
  return { doc: createDoc(w, h), format, layer: "base", name: "pixel-icon" };
}
