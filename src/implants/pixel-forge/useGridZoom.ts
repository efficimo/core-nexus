import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { ZOOM } from "./core/state";

/**
 * Wheel distance, in px, for one zoom step. A mouse notch (about 100 px, or
 * 3 lines) passes it in one event; a trackpad pinch, which sends many small
 * deltas, has to add up to it first.
 */
export const WHEEL_STEP = 40;
/** A pause longer than this starts a new gesture: the partial sum is dropped. */
const GESTURE_GAP_MS = 250;
const LINE_PX = 16;

/** The wheel delta in px, whatever its mode (pixels, lines, pages). */
function deltaPx(e: WheelEvent, page: number): number {
  if (e.deltaMode === WheelEvent.DOM_DELTA_LINE) return e.deltaY * LINE_PX;
  if (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) return e.deltaY * page;
  return e.deltaY;
}

type Anchor = { cx: number; cy: number; clientX: number; clientY: number };

/**
 * Zoom of the drawing grid, by whole factors only (nearest neighbour), kept
 * on a point: the cell under that point stays under it.
 * - Ctrl + wheel (and a trackpad pinch, which arrives as wheel + ctrlKey):
 *   one step per event once WHEEL_STEP is reached, kept on the pointer; the
 *   default is prevented, so the page itself does not zoom.
 * - The wheel alone and Shift + wheel are left to the browser: they scroll
 *   the grid area (down, sideways; a horizontal wheel does the same), then
 *   the page once the area is at its end or has nothing to scroll.
 * - A new grid size starts at the largest whole zoom that fits the area.
 * - `zoomTo(next)` without a point (the − / + buttons, the + and − keys)
 *   keeps the centre of the visible area.
 */
export function useGridZoom(
  zoom: number,
  setZoom: (z: number) => void,
  { w, h }: { w: number; h: number },
): { scroller: RefObject<HTMLDivElement | null>; zoomTo: (next: number, at?: Point) => void } {
  const scroller = useRef<HTMLDivElement>(null);
  const anchor = useRef<Anchor | null>(null);
  const current = useRef(zoom);
  current.current = zoom;

  const zoomTo = useCallback(
    (next: number, at?: Point) => {
      const z = Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round(next)));
      const area = scroller.current;
      const canvas = area?.querySelector("canvas");
      if (z === current.current || !area || !canvas) {
        if (z !== current.current) setZoom(z);
        return;
      }
      const box = area.getBoundingClientRect();
      const clientX = at?.x ?? box.left + area.clientWidth / 2;
      const clientY = at?.y ?? box.top + area.clientHeight / 2;
      const c = canvas.getBoundingClientRect();
      anchor.current = {
        cx: (clientX - c.left) / current.current,
        cy: (clientY - c.top) / current.current,
        clientX,
        clientY,
      };
      setZoom(z);
    },
    [setZoom],
  );

  // After the canvas has its new size: scroll so the anchored cell is back
  // under its point (the browser clamps to the scrollable range).
  useLayoutEffect(() => {
    const a = anchor.current;
    const area = scroller.current;
    const canvas = area?.querySelector("canvas");
    anchor.current = null;
    if (!a || !area || !canvas) return;
    const c = canvas.getBoundingClientRect();
    area.scrollLeft += c.left + a.cx * zoom - a.clientX;
    area.scrollTop += c.top + a.cy * zoom - a.clientY;
  }, [zoom]);

  useEffect(() => {
    const area = scroller.current;
    if (!area) return;
    let sum = 0;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const d = deltaPx(e, area.clientHeight);
      if (e.timeStamp - last > GESTURE_GAP_MS || Math.sign(d) !== Math.sign(sum)) sum = 0;
      last = e.timeStamp;
      sum += d;
      if (Math.abs(sum) < WHEEL_STEP) return;
      const step = sum < 0 ? 1 : -1;
      sum = 0;
      zoomTo(current.current + step, { x: e.clientX, y: e.clientY });
    };
    // Not passive: preventDefault has to stop the page zoom.
    area.addEventListener("wheel", onWheel, { passive: false });
    return () => area.removeEventListener("wheel", onWheel);
  }, [zoomTo]);

  // A new grid size (a format, a model, an import, the draft on load):
  // the largest whole zoom that fits the drawing area, so the grid starts
  // whole and centred. The user's zoom is left alone otherwise.
  const set = useRef(setZoom);
  set.current = setZoom;
  useLayoutEffect(() => {
    const area = scroller.current;
    if (!area || area.clientWidth === 0) return;
    const fit = Math.floor(Math.min(area.clientWidth / w, area.clientHeight / h));
    set.current(Math.min(ZOOM.max, Math.max(ZOOM.min, fit)));
  }, [w, h]);

  return { scroller, zoomTo };
}

type Point = { x: number; y: number };
