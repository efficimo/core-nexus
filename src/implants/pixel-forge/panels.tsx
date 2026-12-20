import {
  Button,
  EmptyState,
  Field,
  Input,
  Panel,
  PixelIcon,
  type PixelIconDef,
  Rule,
  Stepper,
  Tag,
  Textarea,
} from "@core-nexus/ds";
import { type ReactElement, type ReactNode, useMemo, useRef, useState } from "react";
import { type AvatarReport, cellRadius, gen80Line } from "./core/avatar";
import {
  encodeVox,
  K9S_MAX_COLUMNS,
  PNG_SCALE,
  toK9s,
  toPng,
  toSvg,
  toVoxModels,
  VOX_DEPTH,
} from "./core/export";
import { createGrid, type Grid } from "./core/grid";
import { parseTxt, toIconJson, toTxt } from "./core/txt";

/* ── Shared ─────────────────────────────────────────────────────────────── */

function Stat({ label, children }: { label: string; children: ReactNode }): ReactElement {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="plabel-xs">{label}</dt>
      <dd className="text-[18px] leading-none tabular-nums">{children}</dd>
    </div>
  );
}

function download(data: string | Uint8Array, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function iconDef(g: Grid): PixelIconDef {
  return toIconJson(g);
}

/* ── Live control ───────────────────────────────────────────────────────── */

const MAX_LISTED = 12;

type ControlProps = { flat: Grid; lit: number; report: AvatarReport | null; name: string };

/** What gen-80.py checks, live: pixels, max radius, ring used, safe zone. */
export function ControlPanel({ flat, lit, report, name }: ControlProps): ReactElement {
  if (lit === 0) {
    return (
      <Panel title="Control">
        <EmptyState label="Nothing drawn yet." bare />
      </Panel>
    );
  }
  if (!report) {
    return (
      <Panel title="Control">
        <dl className="flex flex-col gap-3">
          <Stat label="Pixels lit">{lit}</Stat>
          <Stat label="Grid">
            {flat.w} × {flat.h}
          </Stat>
        </dl>
        <p className="mt-4 text-[16px] leading-snug">
          The safe-zone checks apply to the 80 × 80 avatar grid.
        </p>
      </Panel>
    );
  }
  const out = report.outside;
  return (
    <Panel title="Control" status={out.length > 0 ? "warn" : "ok"}>
      <dl className="flex flex-col gap-3">
        <Stat label="Pixels lit">{report.lit}</Stat>
        <Stat label="Max radius">{report.rmax.toFixed(2)}</Stat>
        <Stat label="Ring used">
          {report.ringUsed.toFixed(1)} / {report.ringAvailable.toFixed(1)}
        </Stat>
        <Stat label="Outside the safe zone">{out.length}</Stat>
      </dl>
      <Rule className="my-4" />
      <p className="text-[16px] leading-snug">
        A lit cell (x, y) is safe when √((x+0.5−40)² + (y+0.5−40)²) ≤ 38.
      </p>
      {out.length > 0 ? (
        <div className="mt-3 flex flex-col gap-2">
          <Tag status="warn">
            {out.length} {out.length === 1 ? "pixel" : "pixels"} outside, marked on the grid
          </Tag>
          <ul className="text-[16px] leading-snug tabular-nums">
            {out.slice(0, MAX_LISTED).map(([x, y]) => (
              <li key={`${x},${y}`}>
                ({x}, {y}) r {cellRadius(x, y).toFixed(2)}
              </li>
            ))}
            {out.length > MAX_LISTED && <li>… and {out.length - MAX_LISTED} more</li>}
          </ul>
        </div>
      ) : (
        <div className="mt-3">
          <Tag status="ok">Inside the safe zone</Tag>
        </div>
      )}
      <p className="mt-4 text-[14px] leading-snug break-words">{gen80Line(name, report)}</p>
    </Panel>
  );
}

/* ── Preview ────────────────────────────────────────────────────────────── */

const SIZES = [16, 24, 32, 46, 80, 160] as const;

/** The cells of a grid inside its inscribed circle, measured from the cell centres. */
function disc(w: number, h: number): Grid {
  const g = createGrid(w, h);
  const r = Math.min(w, h) / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) <= r) g.cells[y * w + x] = 1;
    }
  }
  return g;
}

function intersect(a: Grid, b: Grid): Grid {
  const g = createGrid(a.w, a.h);
  for (let i = 0; i < g.cells.length; i++) g.cells[i] = (a.cells[i] ?? 0) & (b.cells[i] ?? 0);
  return g;
}

function Sized({ def, size }: { def: PixelIconDef; size: number }): ReactElement {
  const k = size / Math.max(def.w, def.h);
  const whole = Number.isInteger(k);
  return (
    <figure className="flex flex-col items-start gap-2">
      {whole ? (
        <PixelIcon def={def} scale={k} />
      ) : (
        <PixelIcon
          def={def}
          style={{
            width: (def.w * size) / Math.max(def.w, def.h),
            height: (def.h * size) / Math.max(def.w, def.h),
          }}
        />
      )}
      <figcaption className="plabel-xs">
        {size}
        {whole ? "" : " ≈"}
      </figcaption>
    </figure>
  );
}

/**
 * The drawing at its real sizes, white on black and black on white, and in
 * a round crop. A size that is not a whole multiple of the grid is marked
 * ≈: the browser reduces it, which the spec advises against below ~64 px.
 */
export function PreviewPanel({ flat }: { flat: Grid }): ReactElement {
  const def = useMemo(() => iconDef(flat), [flat]);
  const round = useMemo(() => {
    const d = disc(flat.w, flat.h);
    return { disc: iconDef(d), inside: iconDef(intersect(flat, d)) };
  }, [flat]);
  const roundScale = Math.max(1, Math.floor(160 / Math.max(flat.w, flat.h)));
  return (
    <Panel title="Preview">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-4">
          {SIZES.map((s) => (
            <Sized key={s} def={def} size={s} />
          ))}
        </div>
        <div className="pinv flex flex-wrap items-end gap-4 p-3">
          {SIZES.map((s) => (
            <Sized key={s} def={def} size={s} />
          ))}
        </div>
        <figure className="flex flex-col items-start gap-2">
          <div className="grid *:col-start-1 *:row-start-1">
            <PixelIcon def={round.disc} scale={roundScale} className="text-paper" />
            <PixelIcon def={round.inside} scale={roundScale} className="text-ink" />
          </div>
          <figcaption className="plabel-xs">Round crop, pixel for pixel</figcaption>
        </figure>
      </div>
    </Panel>
  );
}

/* ── Export ─────────────────────────────────────────────────────────────── */

type ExportProps = {
  flat: Grid;
  name: string;
  onName: (name: string) => void;
  outside: number;
};

export function ExportPanel({ flat, name, onName, outside }: ExportProps): ReactElement {
  const [scale, setScale] = useState(PNG_SCALE);
  const [depth, setDepth] = useState(VOX_DEPTH);
  const [label, setLabel] = useState("");
  const [copied, setCopied] = useState(false);
  const base = name.trim() || "pixel-icon";
  const k9s = useMemo(() => toK9s(flat, label), [flat, label]);
  const vox = useMemo(() => toVoxModels(flat, depth), [flat, depth]);
  const json = useMemo(() => JSON.stringify(toIconJson(flat)), [flat]);

  const png = async (bg: "transparent" | "black", suffix: string) => {
    download(await toPng(flat, scale, bg), "image/png", `${base}${suffix}.png`);
  };

  return (
    <Panel title="Export">
      <div className="flex flex-col gap-4">
        <Field label="File name">
          <Input value={name} onChange={(e) => onName(e.target.value)} spellCheck={false} />
        </Field>
        {outside > 0 && (
          <Tag status="warn">
            Exports with {outside} {outside === 1 ? "pixel" : "pixels"} outside the safe zone
          </Tag>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => download(toTxt(flat), "text/plain", `${base}.txt`)}>
            .txt
          </Button>
          <Button size="sm" onClick={() => download(toSvg(flat), "image/svg+xml", `${base}.svg`)}>
            .svg
          </Button>
          <Button size="sm" onClick={() => download(json, "application/json", `${base}.json`)}>
            .json
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(json);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy JSON"}
          </Button>
        </div>
        <Rule />
        <Field label={`PNG, ×${scale}: ${flat.w * scale} × ${flat.h * scale} px`}>
          <Stepper label="PNG factor" value={scale} min={1} max={20} onChange={setScale} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => png("transparent", "")}>
            .png
          </Button>
          <Button size="sm" onClick={() => png("black", "-on-black")}>
            -on-black.png
          </Button>
        </div>
        <Rule />
        <Field label="k9s label (line 5)">
          <Input value={label} onChange={(e) => setLabel(e.target.value)} spellCheck={false} />
        </Field>
        {k9s.tooLong.length > 0 && (
          <Tag status="warn">
            {k9s.tooLong.length} k9s {k9s.tooLong.length === 1 ? "line is" : "lines are"} over{" "}
            {K9S_MAX_COLUMNS} columns
          </Tag>
        )}
        <pre className="text-[14px] leading-none whitespace-pre overflow-x-auto">{k9s.text}</pre>
        <div>
          <Button size="sm" onClick={() => download(k9s.text, "text/plain", `${base}.k9s.txt`)}>
            .k9s.txt
          </Button>
        </div>
        <Rule />
        <Field label="Voxel thickness">
          <Stepper label="Voxel thickness" value={depth} min={1} max={16} onChange={setDepth} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={!vox}
            title={vox ? undefined : "Nothing to extrude"}
            onClick={() =>
              vox &&
              download(encodeVox(vox.contour), "application/octet-stream", `${base}-contour.vox`)
            }
          >
            -contour.vox
          </Button>
          <Button
            size="sm"
            disabled={!vox}
            title={vox ? undefined : "Nothing to extrude"}
            onClick={() =>
              vox && download(encodeVox(vox.plein), "application/octet-stream", `${base}-plein.vox`)
            }
          >
            -plein.vox
          </Button>
        </div>
      </div>
    </Panel>
  );
}

/* ── Import ─────────────────────────────────────────────────────────────── */

export type Imported = { grid: Grid; name: string };

/**
 * Reads a `.txt` grid, or the app's JSON icon (`{ w, h, rows }`), from
 * pasted or dropped text.
 */
export function readGrid(text: string): { grid: Grid } | { error: string } {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    try {
      const j = JSON.parse(trimmed) as { rows?: unknown };
      if (Array.isArray(j.rows) && j.rows.every((r) => typeof r === "string")) {
        const r = parseTxt(j.rows.join("\n"));
        return r.ok ? { grid: r.grid } : { error: r.error };
      }
      return { error: "This JSON has no rows." };
    } catch {
      return { error: "This is not valid JSON." };
    }
  }
  const r = parseTxt(text);
  return r.ok ? { grid: r.grid } : { error: r.error };
}

type ImportProps = { onImport: (i: Imported) => void; error: string; attempts: number };

export function ImportPanel({ onImport, error, attempts }: ImportProps): ReactElement {
  const [text, setText] = useState("");
  const [local, setLocal] = useState<{ error: string; attempts: number }>({
    error: "",
    attempts: 0,
  });
  const file = useRef<HTMLInputElement>(null);
  const shown = local.error || error;

  const load = (t: string, name: string) => {
    const r = readGrid(t);
    if ("error" in r) setLocal((s) => ({ error: r.error, attempts: s.attempts + 1 }));
    else {
      setLocal({ error: "", attempts: 0 });
      onImport({ grid: r.grid, name });
    }
  };

  return (
    <Panel title="Import">
      <div className="flex flex-col gap-4">
        <Field label="Paste a .txt grid or a JSON icon" error={shown || undefined}>
          <Textarea
            mono
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            invalid={Boolean(shown)}
            shakeKey={local.attempts + attempts}
            placeholder="#..#&#10;.##.&#10;"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={!text.trim()} onClick={() => load(text, "pasted")}>
            Load the grid
          </Button>
          <Button size="sm" onClick={() => file.current?.click()}>
            Open a file…
          </Button>
          <input
            ref={file}
            type="file"
            accept=".txt,.json,text/plain,application/json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) load(await f.text(), f.name.replace(/\.(txt|json)$/i, ""));
            }}
          />
        </div>
        <p className="text-[16px] leading-snug">
          Or drop a .txt file on the grid. Loading replaces the drawing; Undo brings it back.
        </p>
      </div>
    </Panel>
  );
}
