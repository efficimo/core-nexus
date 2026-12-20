import { type HexIconDef, POINT_IDS } from "@core-nexus/ds";
import { z } from "zod";

/**
 * Validation of the hex icons stored with the implants (domain data). The
 * shapes mirror the plain types of the design system's HexIcon; the
 * `satisfies` check below keeps the two in step.
 */
export const PointIdSchema = z.enum(POINT_IDS);

const LineShapeSchema = z.object({
  type: z.literal("line"),
  pts: z.tuple([PointIdSchema, PointIdSchema]),
  opacity: z.number().min(0).max(1).optional(),
});

const PolygonShapeSchema = z.object({
  type: z.literal("polygon"),
  pts: z.tuple([PointIdSchema, PointIdSchema, PointIdSchema]).rest(PointIdSchema),
  fill: z.boolean().optional(),
  opacity: z.number().min(0).max(1).optional(),
});

const CircleShapeSchema = z.object({
  type: z.literal("circle"),
  center: PointIdSchema,
  r: z.number().positive().optional(),
  fill: z.boolean().optional(),
  opacity: z.number().min(0).max(1).optional(),
});

const PolylineShapeSchema = z.object({
  type: z.literal("polyline"),
  pts: z.tuple([PointIdSchema, PointIdSchema]).rest(PointIdSchema),
  opacity: z.number().min(0).max(1).optional(),
});

export const ShapeSchema = z.discriminatedUnion("type", [
  LineShapeSchema,
  PolygonShapeSchema,
  CircleShapeSchema,
  PolylineShapeSchema,
]);

export const HexIconDefSchema = z.object({
  shapes: z.array(ShapeSchema),
  strokeWidth: z.number().positive().optional(),
});

// A parsed icon is a valid design-system icon.
export type ParsedHexIconDef = z.infer<typeof HexIconDefSchema>;
const _check = (d: ParsedHexIconDef): HexIconDef => d;
void _check;
