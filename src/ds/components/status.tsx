import type { ReactElement } from "react";
import type { IconName } from "./icons/iconNames";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";

/**
 * Semantic state, shared by Panel, Tag and StatusDot. Without colour, a
 * state is read from a sign (and a word where there is room): ✓ ok,
 * ! warning, ✕ error, drawn as pixel glyphs.
 */
export const STATUSES = ["ok", "warn", "error"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  ok: "OK",
  warn: "Warning",
  error: "Error",
};

const STATUS_GLYPH: Record<Status, IconName> = {
  ok: "check",
  warn: "bang",
  error: "cross",
};

/** The sign of a state, decorative: the word or the label carries the meaning. */
export function StatusGlyph({ status, cell }: { status: Status; cell?: number }): ReactElement {
  return <PixelIcon def={ICONS[STATUS_GLYPH[status]]} scale={cell} />;
}
