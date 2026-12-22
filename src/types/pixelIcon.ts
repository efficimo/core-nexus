import { fromRows, iconJsonIssues, iconOf, type PixelIconDef } from "@core-nexus/ds";
import { z } from "zod";

/**
 * Validation of the pixel icons stored in the domain data, `{ w, h, rows }`
 * (the design system's PixelIconJson), turned into what PixelIcon draws.
 * The structural rules (size bounds, one row per line of the grid, `#` and
 * `.` only) are the design system's own, through `iconJsonIssues`: the
 * schema only adds the shape of the object, so each fault is reported once.
 * The path is computed here, once, when the data is read, not at each render.
 */
export const PixelIconSchema = z
  .object({
    w: z.number(),
    h: z.number(),
    rows: z.array(z.string()),
  })
  .superRefine((def, ctx) => {
    for (const message of iconJsonIssues(def)) ctx.addIssue({ code: "custom", message });
  })
  .transform((def): PixelIconDef => iconOf(fromRows(def.rows)));
