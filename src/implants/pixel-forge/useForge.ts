import { useEffect, useReducer } from "react";
import { DRAFT_KEY, type Draft, parseDraft, serializeDraft } from "./core/draft";
import { formatOf } from "./core/formats";
import { type ForgeState, reducer, startState } from "./core/state";
import { templateStart } from "./templates";

/** The draft is written once the drawing pauses this long. */
const SAVE_DELAY_MS = 300;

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

function writeDraft(draft: Draft) {
  try {
    localStorage.setItem(DRAFT_KEY, serializeDraft(draft));
  } catch {
    // Full or refused storage: the draft is not kept, the drawing stays.
  }
}

/** The forge's state, with its draft kept in localStorage. */
export function useForge() {
  const [state, dispatch] = useReducer(reducer, undefined, init);
  const { doc, format, layer, name } = state.history.present;

  useEffect(() => {
    const id = window.setTimeout(() => writeDraft({ doc, format, layer, name }), SAVE_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [doc, format, layer, name]);

  return { state, doc, layer, name, dispatch, format: formatOf(format) };
}
