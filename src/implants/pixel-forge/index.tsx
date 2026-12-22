import { Button, Field, Frame, Panel, Rule, Stepper, Tabs, Tag, ToggleGroup } from "@core-nexus/ds";
import { type DragEvent, type ReactElement, useEffect, useMemo, useState } from "react";
import { avatarReport, isAvatar } from "./core/avatar";
import { clearLayer, flatten, type LayerId } from "./core/doc";
import { FORMATS, type FormatId, formatForSize, type Guide } from "./core/formats";
import { GRID_LIMITS, litCount, type Point } from "./core/grid";
import { canRedo, canUndo } from "./core/history";
import { ZOOM } from "./core/state";
import { TOOLS, type Tool } from "./core/tools";
import { readGrid } from "./core/txt";
import { GridCanvas } from "./GridCanvas";
import { ControlBar, ExportTab, ImportTab } from "./panels";
import { TEMPLATES, templateStart } from "./templates";
import { useForge } from "./useForge";
import { useGridZoom } from "./useGridZoom";

/** The tabs of the side panel, in this order; all stay mounted, so none loses its state. */
const FORGE_TABS = [
  { id: "tools", label: "Tools" },
  { id: "format", label: "Format" },
  { id: "import", label: "Import" },
  { id: "export", label: "Export" },
] as const;
type ForgeTab = (typeof FORGE_TABS)[number]["id"];

/** One empty list each: a new one per render would redraw the canvas each time. */
const NO_GUIDES: readonly Guide[] = [];
const NO_POINTS: readonly Point[] = [];

const LAYERS: readonly { value: LayerId; label: string }[] = [
  { value: "base", label: "Base" },
  { value: "accessory", label: "Accessory" },
];

/** Keys that never reach the shortcuts: typing in a field. */
function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

/**
 * Pixel Forge: draws pixel icons and duck variants on a grid, checks them
 * live against the logo spec (FORMAT-logo-pixel.md), and exports them in
 * the formats of the logo scripts. Everything stays in the browser: the
 * draft in localStorage, the files by download.
 */
export default function PixelForge(): ReactElement {
  const { state, doc, layer, name, dispatch, format } = useForge();
  const { tool, mirror, zoom, showGrid, showGuides, history } = state;
  const { w, h } = doc.base;
  const flat = useMemo(() => flatten(doc), [doc]);
  // What Clear would leave: the active layer emptied (the same doc when there
  // is nothing to clear or the base is locked: the button is then disabled).
  const cleared = useMemo(() => clearLayer(doc, layer), [doc, layer]);
  const lit = useMemo(() => litCount(flat), [flat]);
  const report = useMemo(() => (isAvatar(flat) ? avatarReport(flat) : null), [flat]);
  const outside = report?.outside ?? NO_POINTS;
  const [importError, setImportError] = useState({ error: "", attempts: 0 });
  const [dropping, setDropping] = useState(false);
  const [tab, setTab] = useState<ForgeTab>("tools");
  const { scroller, zoomTo } = useGridZoom(zoom, (z) => dispatch({ type: "zoom", zoom: z }), {
    w,
    h,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.altKey) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? "redo" : "undo" });
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        dispatch({ type: "redo" });
        return;
      }
      if (mod) return;
      const t = TOOLS.find((x) => x.key === key);
      if (t) dispatch({ type: "tool", tool: t.id });
      else if (key === "m") dispatch({ type: "mirror", on: !mirror });
      else if (key === "h") dispatch({ type: "grid", on: !showGrid });
      else if (key === "+" || key === "=") zoomTo(zoom + 1);
      else if (key === "-") zoomTo(zoom - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch, mirror, showGrid, zoom, zoomTo]);

  // The one place of an import error: the Import tab, opened to show it.
  const refuse = (error: string) => {
    setImportError((s) => ({ error, attempts: s.attempts + 1 }));
    setTab("import");
  };

  const load = (text: string, n: string, from = "") => {
    const r = readGrid(text);
    if (!r.ok) return refuse(from + r.error);
    const { grid } = r;
    setImportError((s) => ({ ...s, error: "" }));
    dispatch({
      type: "start",
      start: {
        doc: {
          base: grid,
          accessory: { ...grid, cells: new Uint8Array(grid.cells.length) },
          baseLocked: false,
        },
        format: formatForSize(grid.w, grid.h).id,
        layer: "base",
        name: n,
      },
    });
  };

  const loadFile = async (f: File) => {
    let text: string;
    try {
      text = await f.text();
    } catch {
      // A folder, or a file removed since.
      return refuse(`${f.name}: this file cannot be read.`);
    }
    load(text, f.name.replace(/\.(txt|json)$/i, ""), `${f.name}: `);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDropping(false);
    const f = e.dataTransfer.files[0];
    if (f) loadFile(f);
  };

  const setFormat = (id: FormatId) => {
    const f = FORMATS.find((x) => x.id === id);
    if (f?.size) dispatch({ type: "resize", format: id, w: f.size, h: f.size });
    else dispatch({ type: "resize", format: "free", w, h });
  };

  return (
    // Side by side when the forge itself is at least 60rem wide (a container
    // query, so the app sidebar counts: a 1280 px laptop leaves 1016 px), the
    // tab column 108 --px wide (the four tabs fit unscrolled). Then the forge
    // fills the height it is given (the app's content area, or the viewport
    // in Storybook) and the page does not scroll: the drawing area and the
    // tab panel scroll inside. Narrower, the tabs go under the grid and the
    // forge scrolls as one column.
    <div className="@container h-dvh max-h-full overflow-auto">
      <div className="grid gap-4 p-4 @[60rem]:h-full @[60rem]:grid-cols-[minmax(0,1fr)_calc(var(--px)*108)]">
        <Panel
          grow
          title={`Pixel Forge · ${w} × ${h}`}
          status={outside.length > 0 ? "warn" : undefined}
          highlighted={dropping}
          className="min-w-0 @[60rem]:min-h-0"
        >
          <div className="flex h-full min-h-0 flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                <Tag variant="outline">
                  {layer === "base" ? "Drawing on the base" : "Drawing on the accessory"}
                </Tag>
                {layer === "base" && doc.baseLocked && (
                  <Tag status="warn">Base locked: unlock it to draw</Tag>
                )}
                {mirror && <Tag variant="outline">Mirror</Tag>}
              </div>
              <Stepper
                label="Zoom"
                value={zoom}
                min={ZOOM.min}
                max={ZOOM.max}
                // Room for "×32" whatever the value: the strip never moves.
                display={<span className="inline-block w-[4ch] tabular-nums">×{zoom}</span>}
                onChange={(z) => zoomTo(z)}
              />
            </div>
            {/* The drawing area: a framed box whose size depends on the
                viewport, never on the zoom. The grid sits in its centre while
                it fits, and scrolls inside it once larger: wheel down, Shift +
                wheel sideways; Ctrl + wheel or a pinch zooms (useGridZoom). */}
            <Frame className="flex h-[70dvh] p-[var(--px)] @[60rem]:h-auto @[60rem]:min-h-0 @[60rem]:flex-1">
              {/* biome-ignore lint/a11y/noStaticElementInteractions: dropping a
                  file is a pointer shortcut; the Import panel offers the same by
                  keyboard (Open a file…, paste). */}
              <div
                ref={scroller}
                className="relative flex min-h-0 min-w-0 flex-1 overflow-auto cursor-not-allowed"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropping(true);
                }}
                onDragLeave={() => setDropping(false)}
                onDrop={onDrop}
              >
                {/* m-auto: centred while it fits, scrolled from its edge once larger. */}
                <div className="m-auto shrink-0">
                  <GridCanvas
                    doc={doc}
                    layer={layer}
                    tool={tool}
                    mirror={mirror}
                    zoom={zoom}
                    showGrid={showGrid}
                    guides={showGuides ? format.guides : NO_GUIDES}
                    marked={outside}
                    onDraw={(next, step) => dispatch({ type: "draw", doc: next, step })}
                  />
                </div>
              </div>
            </Frame>
            <p className="text-[16px] leading-snug">
              Drag to paint; right click or Shift to erase. Wheel scrolls, Shift + wheel sideways,
              Ctrl + wheel or pinch zooms. Keyboard: Tab to the grid, arrows, Space.
            </p>
            <Rule />
            <ControlBar flat={flat} lit={lit} report={report} name={name.trim() || "pixel-icon"} />
          </div>
        </Panel>

        <Panel grow title="Forge" className="min-w-0 @[60rem]:min-h-0">
          <Tabs value={tab} onValueChange={(v) => setTab(v as ForgeTab)} className="h-full">
            <Tabs.List label="Forge panels">
              {FORGE_TABS.map((t) => (
                <Tabs.Tab key={t.id} value={t.id}>
                  {t.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            <Tabs.Panel className="overflow-y-auto" value="tools">
              <div className="flex flex-col gap-4">
                <Field label="Tool">
                  <ToggleGroup
                    label="Tool"
                    value={tool}
                    onChange={(t: Tool) => dispatch({ type: "tool", tool: t })}
                    options={TOOLS.map((t) => ({
                      value: t.id,
                      label: `${t.label} ${t.key.toUpperCase()}`,
                      title: `${t.label} (${t.key.toUpperCase()})`,
                    }))}
                  />
                </Field>
                <Field label="Options">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      selected={mirror}
                      title="Horizontal mirror (M)"
                      onClick={() => dispatch({ type: "mirror", on: !mirror })}
                    >
                      Mirror M
                    </Button>
                    <Button
                      size="sm"
                      selected={showGrid}
                      title="Grid lines (H)"
                      onClick={() => dispatch({ type: "grid", on: !showGrid })}
                    >
                      Grid H
                    </Button>
                    <Button
                      size="sm"
                      selected={showGuides}
                      disabled={format.guides.length === 0}
                      title={
                        format.guides.length
                          ? format.guides.map((g) => g.label).join(", ")
                          : "No guides for this format"
                      }
                      onClick={() => dispatch({ type: "guides", on: !showGuides })}
                    >
                      Guides
                    </Button>
                  </div>
                </Field>
                <Field label="History">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={!canUndo(history)}
                      title="Undo (Ctrl+Z)"
                      onClick={() => dispatch({ type: "undo" })}
                    >
                      Undo
                    </Button>
                    <Button
                      size="sm"
                      disabled={!canRedo(history)}
                      title="Redo (Ctrl+Shift+Z, Ctrl+Y)"
                      onClick={() => dispatch({ type: "redo" })}
                    >
                      Redo
                    </Button>
                    {/* Destructive, so the danger fill; undoable, so no dialog. */}
                    <Button
                      size="sm"
                      fill="dither-25"
                      disabled={cleared === doc}
                      title={
                        cleared === doc
                          ? layer === "base" && doc.baseLocked
                            ? "The base is locked"
                            : "Nothing drawn on this layer"
                          : `Clear the ${layer} layer (Undo brings it back)`
                      }
                      onClick={() => dispatch({ type: "draw", doc: cleared, step: "commit" })}
                    >
                      Clear
                    </Button>
                  </div>
                </Field>
                <Field label="Layer">
                  <div className="flex flex-wrap items-center gap-2">
                    <ToggleGroup
                      label="Layer"
                      value={layer}
                      onChange={(l: LayerId) => dispatch({ type: "layer", layer: l })}
                      options={LAYERS}
                    />
                    <Button
                      size="sm"
                      selected={doc.baseLocked}
                      title="Lock the base layer (the model)"
                      onClick={() => dispatch({ type: "lock", locked: !doc.baseLocked })}
                    >
                      {doc.baseLocked ? "Base locked" : "Lock base"}
                    </Button>
                  </div>
                </Field>
              </div>
            </Tabs.Panel>
            <Tabs.Panel className="overflow-y-auto" value="format">
              <div className="flex flex-col gap-4">
                <Field label="Format">
                  <ToggleGroup
                    label="Format"
                    value={format.id}
                    onChange={setFormat}
                    options={FORMATS.map((f) => ({ value: f.id, label: f.label }))}
                  />
                </Field>
                {format.id === "free" && (
                  <div className="flex flex-wrap gap-6">
                    <Field label="Width">
                      <Stepper
                        label="Width"
                        value={w}
                        min={GRID_LIMITS.min}
                        max={GRID_LIMITS.max}
                        onChange={(v) => dispatch({ type: "resize", format: "free", w: v, h })}
                      />
                    </Field>
                    <Field label="Height">
                      <Stepper
                        label="Height"
                        value={h}
                        min={GRID_LIMITS.min}
                        max={GRID_LIMITS.max}
                        onChange={(v) => dispatch({ type: "resize", format: "free", w, h: v })}
                      />
                    </Field>
                  </div>
                )}
                <Field label="Start from">
                  <div className="flex flex-wrap gap-2">
                    {TEMPLATES.map((t) => (
                      <Button
                        key={t.id}
                        size="sm"
                        onClick={() =>
                          dispatch({ type: "start", start: templateStart(t.id, w, h, format.id) })
                        }
                      >
                        {t.label}
                      </Button>
                    ))}
                  </div>
                </Field>
                <p className="text-[16px] leading-snug">
                  Changing the format keeps the drawing centred. A model replaces the drawing; Undo
                  brings it back.
                </p>
              </div>
            </Tabs.Panel>
            <Tabs.Panel className="overflow-y-auto" value="import">
              <ImportTab
                onLoad={load}
                onFile={loadFile}
                error={importError.error}
                attempts={importError.attempts}
              />
            </Tabs.Panel>
            <Tabs.Panel className="overflow-y-auto" value="export">
              <ExportTab
                flat={flat}
                name={name}
                onName={(n) => dispatch({ type: "name", name: n })}
                outside={outside.length}
              />
            </Tabs.Panel>
          </Tabs>
        </Panel>
      </div>
    </div>
  );
}
