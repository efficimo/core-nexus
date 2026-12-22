import { flash, TICK_MS, WAVE_TICKS } from "@core-nexus/ds";

/** Frames without a move before the wave starts: the cards that switch on above take their room first. */
const STILL_FRAMES = 3;
/** Frames waited for that; past them (a long scroll), no wave. */
const PATIENCE = 60;

function placeOf(el: Element): string {
  const { left, top, width, height } = el.getBoundingClientRect();
  return `${left} ${top} ${width} ${height}`;
}

/** Whether the whole element shows: on screen, not clipped by a scroller, nothing over it. */
function inFullView(el: Element): boolean {
  const { left, top, right, bottom } = el.getBoundingClientRect();
  // Inside the stepped corners, which are cut out of the element.
  const inset = Math.min(12, (right - left) / 4, (bottom - top) / 4);
  return [left + inset, right - inset].every((x) =>
    [top + inset, bottom - inset].every((y) => el.contains(document.elementFromPoint(x, y))),
  );
}

/**
 * The wave of stars on an element that may move. The wave is drawn over the
 * page, where the element was when it started (ds, `flash`): it waits for
 * the element to be still, plays only if the element shows whole, and stops
 * as soon as it moves (a scroll, a card gone above). Returns the stop
 * function.
 */
export function waveInPlace(el: Element): () => void {
  let place = placeOf(el);
  let still = 0;
  let frames = 0;
  let wave: (() => void) | null = null;
  let deadline = 0;
  let raf = requestAnimationFrame(function step() {
    const now = placeOf(el);
    const moved = now !== place;
    place = now;
    frames += 1;
    if (wave) {
      if (moved) wave();
      // The wave is over (twice its length: its timer may lag).
      if (moved || performance.now() > deadline) return;
    } else {
      still = moved ? 0 : still + 1;
      if (still >= STILL_FRAMES) {
        if (!inFullView(el)) return;
        wave = flash(el, WAVE_TICKS, { style: "stars" });
        deadline = performance.now() + 2 * WAVE_TICKS * TICK_MS;
      } else if (frames > PATIENCE) return;
    }
    raf = requestAnimationFrame(step);
  });
  return () => {
    cancelAnimationFrame(raf);
    wave?.();
  };
}
