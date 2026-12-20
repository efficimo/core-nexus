import { Button, Field, Panel, Rule, Stepper, Tabs, Tag, ToggleGroup } from "@core-nexus/ds";
import { type DragEvent, type ReactElement, useEffect, useMemo, useState } from "react";
import { avatarReport, isAvatar } from "./core/avatar";
import { flatten, type LayerId } from "./core/doc";
import { FORMATS, type FormatId, formatForSize } from "./core/formats";
import { GRID_LIMITS, litCount } from "./core/grid";
import { canRedo, canUndo } from "./core/history";
import { TOOLS, type Tool } from "./core/tools";
import { GridCanvas } from "./GridCanvas";
import { ControlBar, ExportTab, type Imported, ImportTab, readGrid } from "./panels";
import { TEMPLATES, templateStart } from "./templates";
import { useForge, ZOOM } from "./useForge";
import { useGridZoom } from "./useGridZoom";

/** The tabs of the side panel, in this order; all stay mounted, so none loses its state. */
const FORGE_TABS = [
  { id: "tools", label: "Tools" },
  { id: "format", label: "Format" },
  { id: "import", label: "Import" },
  { id: "export", label: "Export" },
] as const;
type ForgeTab = (typeof FORGE_TABS)[number]["id"];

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
  const { state, doc, dispatch, format } = useForge();
  const { tool, layer, mirror, zoom, showGrid, showGuides, history, name } = state;
  const { w, h } = doc.base;
  const flat = useMemo(() => flatten(doc), [doc]);
  const lit = useMemo(() => litCount(flat), [flat]);
  const report = useMemo(() => (isAvatar(flat) ? avatarReport(flat) : null), [flat]);
  const outside = report?.outside ?? [];
  const [importError, setImportError] = useState({ error: "", attempts: 0 });
  const [dropping, setDropping] = useState(false);
  const [tab, setTab] = useState<ForgeTab>("tools");
  const { scroller, zoomTo } = useGridZoom(zoom, (z) => dispatch({ type: "zoom", zoom: z }));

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

  const onImport = ({ grid, name: n }: Imported) => {
    setImportError({ error: "", attempts: 0 });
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

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDropping(false);
    const f = e.dataTransfer.files[0];
    if (!f) return;
    const r = readGrid(await f.text());
    if ("error" in r)
      setImportError((s) => ({ error: `${f.name}: ${r.error}`, attempts: s.attempts + 1 }));
    else onImport({ grid: r.grid, name: f.name.replace(/\.(txt|json)$/i, "") });
  };

  const setFormat = (id: FormatId) => {
    const f = FORMATS.find((x) => x.id === id);
    if (f?.size) dispatch({ type: "resize", format: id, w: f.size, h: f.size });
    else dispatch({ type: "resize", format: "free", w, h });
  };

  return (
    // Below xl the tab panel goes under the grid; from xl it is a fixed
    // column of 108 --px (the four tabs fit unscrolled) on the right, the grid taking the rest.
    <div className="grid items-start gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_calc(var(--px)*108)]">
      <Panel
        title={`Pixel Forge · ${w} × ${h}`}
        status={outside.length > 0 ? "warn" : undefined}
        highlighted={dropping}
        className="min-w-0"
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Tag variant="outline">
              {layer === "base" ? "Drawing on the base" : "Drawing on the accessory"}
            </Tag>
            {layer === "base" && doc.baseLocked && (
              <Tag status="warn">Base locked: unlock it to draw</Tag>
            )}
            {mirror && <Tag variant="outline">Mirror</Tag>}
          </div>
          {/* The grid area: scrolls with the wheel (down) and Shift + wheel
              (sideways), zooms with Ctrl + wheel or a pinch (useGridZoom);
              the zoom control sits in its top-right corner, out of the scroll. */}
          <div className="relative">
            {/* biome-ignore lint/a11y/noStaticElementInteractions: dropping a
                file is a pointer shortcut; the Import panel offers the same by
                keyboard (Open a file…, paste). */}
            <div
              ref={scroller}
              className="overflow-auto max-h-[75vh] cursor-not-allowed"
              onDragOver={(e) => {
                e.preventDefault();
                setDropping(true);
              }}
              onDragLeave={() => setDropping(false)}
              onDrop={onDrop}
            >
              <GridCanvas
                doc={doc}
                layer={layer}
                tool={tool}
                mirror={mirror}
                zoom={zoom}
                showGrid={showGrid}
                guides={showGuides ? format.guides : []}
                marked={outside}
                onDraw={(next, step) => dispatch({ type: "draw", doc: next, step })}
              />
            </div>
            <div className="absolute right-4 top-0 bg-ink p-1">
              <Stepper
                label="Zoom"
                value={zoom}
                min={ZOOM.min}
                max={ZOOM.max}
                display={`×${zoom}`}
                onChange={(z) => zoomTo(z)}
              />
            </div>
          </div>
          <p className="text-[16px] leading-snug">
            Drag to paint; right click or Shift to erase. Wheel scrolls, Shift + wheel sideways,
            Ctrl + wheel or pinch zooms. Keyboard: Tab to the grid, arrows, Space.
          </p>
          <Rule />
          <ControlBar flat={flat} lit={lit} report={report} name={name.trim() || "pixel-icon"} />
        </div>
      </Panel>

      <Panel title="Forge" className="min-w-0">
        <Tabs value={tab} onValueChange={(v) => setTab(v as ForgeTab)}>
          <Tabs.List label="Forge panels">
            {FORGE_TABS.map((t) => (
              <Tabs.Tab key={t.id} value={t.id}>
                {t.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Panel value="tools">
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
          <Tabs.Panel value="format">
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
          <Tabs.Panel value="import">
            <ImportTab
              onImport={onImport}
              error={importError.error}
              attempts={importError.attempts}
            />
          </Tabs.Panel>
          <Tabs.Panel value="export">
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
  );
}
