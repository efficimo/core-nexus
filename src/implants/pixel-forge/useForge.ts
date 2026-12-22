import { useEffect, useReducer, useRef, useState } from "react";
import { DRAFT_KEY, type Draft, parseDraft, serializeDraft } from "./core/draft";
import { formatOf } from "./core/formats";
import { createSaver } from "./core/saver";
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
  const { present } = state.history;
  const { doc, format, layer, name } = present;

  const [saver] = useState(() => createSaver(writeDraft, SAVE_DELAY_MS));
  // Only what changed since the forge opened: leaving the route mounts it a
  // second time for a moment, from the draft of before the last write.
  const seen = useRef(present);
  useEffect(() => {
    if (seen.current === present) return;
    seen.current = present;
    saver.save(present);
  }, [saver, present]);
  // The last change is not lost when the forge or the page is left before the delay.
  useEffect(() => {
    window.addEventListener("pagehide", saver.flush);
    return () => {
      window.removeEventListener("pagehide", saver.flush);
      saver.flush();
    };
  }, [saver]);

  return { state, doc, layer, name, dispatch, format: formatOf(format) };
}
