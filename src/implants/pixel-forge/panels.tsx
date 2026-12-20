import { Button, Field, Input, Rule, Stepper, Tag, Textarea } from "@core-nexus/ds";
import { type ReactElement, useMemo, useRef, useState } from "react";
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
import type { Grid } from "./core/grid";
import { parseTxt, toIconJson, toTxt } from "./core/txt";

/* ── Shared ─────────────────────────────────────────────────────────────── */

function download(data: string | Uint8Array, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ── Live control ───────────────────────────────────────────────────────── */

const MAX_LISTED = 12;

type ControlProps = { flat: Grid; lit: number; report: AvatarReport | null; name: string };

/**
 * The status bar under the grid: what gen-80.py checks, live (pixels, max
 * radius, ring used, safe zone), the cells outside the safe zone, and the
 * line the script prints. Off the 80 avatar grid, the count alone.
 */
export function ControlBar({ flat, lit, report, name }: ControlProps): ReactElement {
  if (!report) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Tag variant="outline">{lit} lit</Tag>
        <Tag variant="outline">
          {flat.w} × {flat.h}
        </Tag>
        {lit === 0 && <Tag variant="outline">Nothing drawn yet</Tag>}
        <span className="plabel-xs">Safe-zone checks: 80 × 80 avatar grid only</span>
      </div>
    );
  }
  const out = report.outside;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Tag variant="outline">{report.lit} lit</Tag>
        <Tag variant="outline">r max {report.rmax.toFixed(2)}</Tag>
        <Tag variant="outline">
          ring {report.ringUsed.toFixed(1)} / {report.ringAvailable.toFixed(1)}
        </Tag>
        {out.length > 0 ? (
          <Tag status="warn">
            {out.length} {out.length === 1 ? "pixel" : "pixels"} outside the safe zone
          </Tag>
        ) : (
          <Tag status="ok">Inside the safe zone</Tag>
        )}
      </div>
      {out.length > 0 && (
        <p className="text-[16px] leading-snug tabular-nums">
          Marked on the grid:{" "}
          {out
            .slice(0, MAX_LISTED)
            .map(([x, y]) => `(${x}, ${y}) r ${cellRadius(x, y).toFixed(2)}`)
            .join(", ")}
          {out.length > MAX_LISTED && `, … and ${out.length - MAX_LISTED} more`}
        </p>
      )}
      <p className="text-[14px] leading-snug break-words">
        {gen80Line(name, report)} · safe when √((x+0.5−40)² + (y+0.5−40)²) ≤ 38
      </p>
    </div>
  );
}

/* ── Export ─────────────────────────────────────────────────────────────── */

type ExportProps = {
  flat: Grid;
  name: string;
  onName: (name: string) => void;
  outside: number;
};

export function ExportTab({ flat, name, onName, outside }: ExportProps): ReactElement {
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

export function ImportTab({ onImport, error, attempts }: ImportProps): ReactElement {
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
  );
}
