import { type PixelIconDef, pixelIconIssues } from "@core-nexus/ds";
import { z } from "zod";

/**
 * Validation of the pixel icons stored in the domain data. The structural
 * rules (size bounds, one row per line of the grid, `#` and `.` only) are
 * the design system's own, through `pixelIconIssues`: the schema only adds
 * the shape of the object, so each fault is reported once.
 */
export const PixelIconSchema = z
  .object({
    w: z.number(),
    h: z.number(),
    rows: z.array(z.string()),
  })
  .superRefine((def, ctx) => {
    for (const message of pixelIconIssues(def)) ctx.addIssue({ code: "custom", message });
  });

// A parsed icon is a valid design-system icon.
export type ParsedPixelIconDef = z.infer<typeof PixelIconSchema>;
const _check = (d: ParsedPixelIconDef): PixelIconDef => d;
void _check;
