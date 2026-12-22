import { cx, PHOSPHORS, usePixelStyle } from "@core-nexus/ds";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { canEdit, type ForgeDoc, flatten, type LayerId } from "./core/doc";
import type { Guide } from "./core/formats";
import { getCell, type Point, setCells } from "./core/grid";
import { applyStroke, isShapeTool, type Stroke, type Tool } from "./core/tools";

type Props = {
  doc: ForgeDoc;
  layer: LayerId;
  tool: Tool;
  mirror: boolean;
  zoom: number;
  showGrid: boolean;
  guides: readonly Guide[];
  /** Lit cells to point out (outside the safe zone). */
  marked: readonly Point[];
  onDraw: (doc: ForgeDoc, step: "commit" | "replace") => void;
};

type Active = {
  stroke: Stroke;
  /** The document at the press: shapes are redrawn from it. */
  base: ForgeDoc;
  /** The document as last drawn by this stroke. */
  doc: ForgeDoc;
  start: Point;
  last: Point;
  committed: boolean;
};

/** Below this zoom, the grid lines and marks would cover the cells. */
const DETAIL_ZOOM = 4;

/** Calls back at each change of devicePixelRatio (page zoom, a window moved to another screen). */
function onRatioChange(callback: () => void): () => void {
  let query: MediaQueryList;
  // A query matches one ratio: each change needs the query of the next one.
  const watch = () => {
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", changed, { once: true });
  };
  const changed = () => {
    watch();
    callback();
  };
  watch();
  return () => query.removeEventListener("change", changed);
}

/**
 * The editing grid: a canvas drawn in nearest-neighbour, one colour per
 * cell, ink and paper only. Lit cells in paper; when drawing on the
 * accessory, the base's own cells in a 50 % dither so the layers read
 * apart. Grid lines, guides and the keyboard cursor are drawn in
 * "difference" so they read on ink as on paper.
 */
export function GridCanvas({
  doc,
  layer,
  tool,
  mirror,
  zoom,
  showGrid,
  guides,
  marked,
  onDraw,
}: Props): ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);
  const active = useRef<Active | null>(null);
  const [cursor, setCursor] = useState<Point>([0, 0]);
  const [focused, setFocused] = useState(false);
  const [message, setMessage] = useState("");
  const { w, h } = doc.base;
  const locked = !canEdit(doc, layer);
  const { ink, paper } = PHOSPHORS[usePixelStyle().phosphor];
  const dpr = useSyncExternalStore(onRatioChange, () => window.devicePixelRatio || 1);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // Setting a size, even the same one, allocates the canvas again.
    const width = Math.round(w * zoom * dpr);
    const height = Math.round(h * zoom * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    // Cell edges on whole device pixels: no seam, no blur.
    const edge = (i: number) => Math.round(i * zoom * dpr);
    const cell = (x: number, y: number, inset = 0) => {
      const x0 = edge(x);
      const y0 = edge(y);
      const cw = edge(x + 1) - x0;
      const ch = edge(y + 1) - y0;
      const d = Math.floor(Math.min(cw, ch) * inset);
      ctx.fillRect(x0 + d, y0 + d, cw - 2 * d, ch - 2 * d);
    };

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const tile = document.createElement("canvas");
    tile.width = 2;
    tile.height = 2;
    const t = tile.getContext("2d");
    if (t) {
      t.fillStyle = paper;
      t.fillRect(0, 0, 1, 1);
      t.fillRect(1, 1, 1, 1);
    }
    const dither = ctx.createPattern(tile, "repeat");
    const flat = flatten(doc);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (getCell(flat, x, y) === 0) continue;
        const baseOnly = layer === "accessory" && getCell(doc.accessory, x, y) === 0;
        ctx.fillStyle = baseOnly && dither ? dither : paper;
        cell(x, y);
      }
    }

    const detail = zoom >= DETAIL_ZOOM;
    if (detail) {
      ctx.fillStyle = ink;
      for (const [x, y] of marked) cell(x, y, 0.3);
    }

    ctx.globalCompositeOperation = "difference";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    if (showGrid && detail) {
      // One device pixel at each inner cell corner: the grid reads without
      // covering the drawing with a texture.
      ctx.fillStyle = "#fff";
      for (let y = 1; y < h; y++) {
        for (let x = 1; x < w; x++) ctx.fillRect(edge(x), edge(y), 1, 1);
      }
    }
    ctx.setLineDash([Math.max(2, Math.round(2 * dpr)), Math.max(2, Math.round(2 * dpr))]);
    for (const g of guides) {
      ctx.beginPath();
      if (g.kind === "circle")
        ctx.arc(g.cx * zoom * dpr, g.cy * zoom * dpr, g.r * zoom * dpr, 0, 2 * Math.PI);
      else
        ctx.rect(
          edge(g.x) + 0.5,
          edge(g.y) + 0.5,
          edge(g.x + g.w) - edge(g.x) - 1,
          edge(g.y + g.h) - edge(g.y) - 1,
        );
      ctx.stroke();
    }
    if (focused) {
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(2, Math.round(dpr));
      const [x, y] = cursor;
      const o = ctx.lineWidth / 2;
      ctx.strokeRect(
        edge(x) + o,
        edge(y) + o,
        edge(x + 1) - edge(x) - 2 * o,
        edge(y + 1) - edge(y) - 2 * o,
      );
    }
  }, [doc, layer, zoom, showGrid, guides, marked, focused, cursor, w, h, ink, paper, dpr]);

  const cellAt = (e: PointerEvent<HTMLCanvasElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * w);
    const y = Math.floor(((e.clientY - r.top) / r.height) * h);
    return [Math.min(w - 1, Math.max(0, x)), Math.min(h - 1, Math.max(0, y))];
  };

  const draw = (a: Active, next: ForgeDoc) => {
    if (next === a.doc) return;
    onDraw(next, a.committed ? "replace" : "commit");
    a.committed = true;
    a.doc = next;
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    const p = cellAt(e);
    setCursor(p);
    if (locked) {
      setMessage("The base layer is locked. Unlock it, or draw on the accessory.");
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const erase = e.button === 2 || e.shiftKey;
    const a: Active = {
      stroke: { tool, layer, mirror, value: erase ? 0 : 1 },
      base: doc,
      doc,
      start: p,
      last: p,
      committed: false,
    };
    active.current = a;
    draw(a, applyStroke(doc, a.stroke, p, p));
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const a = active.current;
    if (!a || a.stroke.tool === "fill") return;
    const p = cellAt(e);
    if (p[0] === a.last[0] && p[1] === a.last[1]) return;
    const next = isShapeTool(a.stroke.tool)
      ? applyStroke(a.base, a.stroke, a.start, p)
      : applyStroke(a.doc, a.stroke, a.last, p);
    a.last = p;
    setCursor(p);
    draw(a, next);
  };

  const end = () => {
    active.current = null;
  };

  const describe = (p: Point, d: ForgeDoc) => {
    const own = getCell(d[layer], p[0], p[1]) === 1;
    const lit = getCell(flatten(d), p[0], p[1]) === 1;
    const state = own ? "on" : lit ? "on (other layer)" : "off";
    return `Column ${p[0] + 1}, row ${p[1] + 1}: ${state}.`;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const step = e.shiftKey ? 8 : 1;
    const moves: Record<string, Point> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      const p: Point = [
        Math.min(w - 1, Math.max(0, cursor[0] + m[0])),
        Math.min(h - 1, Math.max(0, cursor[1] + m[1])),
      ];
      setCursor(p);
      setMessage(describe(p, doc));
      return;
    }
    if (e.key === " ") {
      e.preventDefault();
      if (locked) {
        setMessage("The base layer is locked.");
        return;
      }
      const on = getCell(doc[layer], cursor[0], cursor[1]) === 1;
      const grid = setCells(doc[layer], [cursor], on ? 0 : 1, mirror);
      const next = { ...doc, [layer]: grid };
      onDraw(next, "commit");
      setMessage(describe(cursor, next));
    }
  };

  return (
    <>
      {/* biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: the
          canvas takes the keys itself (arrows, Space); "application" tells a
          screen reader to pass them through. */}
      <canvas
        ref={ref}
        style={{ width: w * zoom, height: h * zoom }}
        className={cx(
          "block shrink-0 touch-none outline-none",
          locked ? "cursor-not-allowed" : "cursor-crosshair",
        )}
        tabIndex={0}
        role="application"
        aria-roledescription="pixel grid"
        aria-label={`Pixel grid, ${w} by ${h}, ${layer} layer${locked ? ", locked" : ""}. Arrow keys move, Shift moves by 8, Space toggles the cell.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={onKeyDown}
        onFocus={() => {
          setFocused(true);
          setMessage(describe(cursor, doc));
        }}
        onBlur={() => setFocused(false)}
      />
      <p className="sr-only" aria-live="polite">
        {message}
      </p>
    </>
  );
}
