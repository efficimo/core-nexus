import { useEffect, useReducer } from "react";
import { type ForgeDoc, type LayerId, resizeDoc } from "./core/doc";
import { DRAFT_KEY, parseDraft, serializeDraft } from "./core/draft";
import { type FormatId, formatOf } from "./core/formats";
import { commit, createHistory, type History, redo, replace, undo } from "./core/history";
import type { Tool } from "./core/tools";
import { type Start, templateStart } from "./templates";

export type ForgeState = {
  history: History<ForgeDoc>;
  format: FormatId;
  layer: LayerId;
  tool: Tool;
  mirror: boolean;
  /** Screen pixels per cell, a whole number. */
  zoom: number;
  showGrid: boolean;
  showGuides: boolean;
  name: string;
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

function startState(start: Start): ForgeState {
  const { w } = start.doc.base;
  return {
    history: createHistory(start.doc),
    format: start.format,
    layer: start.layer,
    tool: "pencil",
    mirror: false,
    zoom: fitZoom(w, start.doc.base.h),
    showGrid: true,
    showGuides: true,
    name: start.name,
  };
}

function reducer(s: ForgeState, a: ForgeAction): ForgeState {
  switch (a.type) {
    case "draw":
      return {
        ...s,
        history: a.step === "commit" ? commit(s.history, a.doc) : replace(s.history, a.doc),
      };
    case "undo":
      return { ...s, history: undo(s.history) };
    case "redo":
      return { ...s, history: redo(s.history) };
    case "tool":
      return { ...s, tool: a.tool };
    case "layer":
      return { ...s, layer: a.layer };
    case "lock":
      return {
        ...s,
        history: commit(s.history, { ...s.history.present, baseLocked: a.locked }),
      };
    case "mirror":
      return { ...s, mirror: a.on };
    case "zoom":
      return { ...s, zoom: Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round(a.zoom))) };
    case "grid":
      return { ...s, showGrid: a.on };
    case "guides":
      return { ...s, showGuides: a.on };
    case "resize": {
      const doc = resizeDoc(s.history.present, a.w, a.h);
      // The zoom is refitted to the drawing area by useGridZoom on a new size.
      return { ...s, format: a.format, history: commit(s.history, doc) };
    }
    case "start":
      return {
        ...s,
        format: a.start.format,
        layer: a.start.layer,
        name: a.start.name,
        history: commit(s.history, a.start.doc),
      };
    case "name":
      return { ...s, name: a.name };
  }
}

function init(): ForgeState {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(DRAFT_KEY);
  } catch {
    // Storage refused (private mode): start from the duck.
  }
  const draft = parseDraft(stored);
  return startState(draft ?? templateStart("duck-80", 80, 80, "80"));
}

/** The forge's state, with its draft kept in localStorage. */
export function useForge() {
  const [state, dispatch] = useReducer(reducer, undefined, init);
  const doc = state.history.present;
  const { format, layer, name } = state;

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, serializeDraft({ doc, format, layer, name }));
      } catch {
        // Full or refused storage: the draft is not kept, the drawing stays.
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [doc, format, layer, name]);

  return { state, doc, dispatch, format: formatOf(format) };
}
