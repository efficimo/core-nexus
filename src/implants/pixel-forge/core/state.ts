import type { Start } from "../templates";
import { type ForgeDoc, type LayerId, resizeDoc } from "./doc";
import type { FormatId } from "./formats";
import { commit, createHistory, type History, redo, replace, undo } from "./history";
import type { Tool } from "./tools";

/**
 * One state of the history: the document, and what has to come back with it.
 * Undoing a resize restores its format; undoing the start of another drawing
 * (a model, an import) restores the active layer and the name too.
 */
export type ForgeStep = {
  doc: ForgeDoc;
  format: FormatId;
  layer: LayerId;
  name: string;
  /** Which drawing this is: a model or an import starts another one. */
  drawing: number;
};

export type ForgeState = {
  history: History<ForgeStep>;
  tool: Tool;
  mirror: boolean;
  /** Screen pixels per cell, a whole number. */
  zoom: number;
  showGrid: boolean;
  showGuides: boolean;
};

export type ForgeAction =
  | { type: "draw"; doc: ForgeDoc; step: "commit" | "replace" }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "tool"; tool: Tool }
  | { type: "layer"; layer: LayerId }
  | { type: "lock"; locked: boolean }
  | { type: "mirror"; on: boolean }
  | { type: "zoom"; zoom: number }
  | { type: "grid"; on: boolean }
  | { type: "guides"; on: boolean }
  | { type: "resize"; format: FormatId; w: number; h: number }
  | { type: "start"; start: Start }
  | { type: "name"; name: string };

export const ZOOM = { min: 1, max: 32 } as const;

/**
 * The largest whole zoom that keeps the grid within about 560 px: the first
 * render only, before useGridZoom fits it to the drawing area.
 */
export function fitZoom(w: number, h: number): number {
  return Math.min(ZOOM.max, Math.max(ZOOM.min, Math.floor(560 / Math.max(w, h))));
}

export function startState(start: Start): ForgeState {
  const { w, h } = start.doc.base;
  return {
    history: createHistory({ ...start, drawing: 0 }),
    tool: "pencil",
    mirror: false,
    zoom: fitZoom(w, h),
    showGrid: true,
    showGuides: true,
  };
}

/** The present changed in place: not a step of its own, and the redo branch stays. */
function amend(s: ForgeState, change: Partial<ForgeStep>): ForgeState {
  return { ...s, history: { ...s.history, present: { ...s.history.present, ...change } } };
}

/**
 * After an undo or a redo: within one drawing, the layer and the name are the
 * user's current ones, not those of the time of the step.
 */
function travel(s: ForgeState, history: History<ForgeStep>): ForgeState {
  const { drawing, layer, name } = s.history.present;
  const next = { ...s, history };
  return history.present.drawing === drawing ? amend(next, { layer, name }) : next;
}

export function reducer(s: ForgeState, a: ForgeAction): ForgeState {
  const { present } = s.history;
  switch (a.type) {
    case "draw": {
      if (a.doc === present.doc) return s;
      const next = { ...present, doc: a.doc };
      return {
        ...s,
        history: a.step === "commit" ? commit(s.history, next) : replace(s.history, next),
      };
    }
    case "undo":
      return travel(s, undo(s.history));
    case "redo":
      return travel(s, redo(s.history));
    case "tool":
      return { ...s, tool: a.tool };
    case "layer":
      return amend(s, { layer: a.layer });
    case "lock": {
      const doc = { ...present.doc, baseLocked: a.locked };
      return { ...s, history: commit(s.history, { ...present, doc }) };
    }
    case "mirror":
      return { ...s, mirror: a.on };
    case "zoom":
      return { ...s, zoom: Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round(a.zoom))) };
    case "grid":
      return { ...s, showGrid: a.on };
    case "guides":
      return { ...s, showGuides: a.on };
    case "resize": {
      const { w, h } = present.doc.base;
      if (a.w === w && a.h === h) {
        // Same grid under another format (24 to free): nothing to undo.
        return a.format === present.format ? s : amend(s, { format: a.format });
      }
      // The zoom is refitted to the drawing area by useGridZoom on a new size.
      const doc = resizeDoc(present.doc, a.w, a.h);
      return { ...s, history: commit(s.history, { ...present, doc, format: a.format }) };
    }
    case "start":
      return {
        ...s,
        history: commit(s.history, { ...a.start, drawing: s.history.present.drawing + 1 }),
      };
    case "name":
      return amend(s, { name: a.name });
  }
}
