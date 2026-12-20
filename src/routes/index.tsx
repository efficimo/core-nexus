import { Panel } from "@core-nexus/ds";
import { createFileRoute } from "@tanstack/react-router";
import type { CSSProperties } from "react";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

const grid: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "24px" };
const wide: CSSProperties = { flex: "2 1 540px" };
const cell: CSSProperties = { flex: "1 1 260px" };

function Dashboard() {
  return (
    <div style={grid}>
      <Panel title="Overview" style={wide} />
      <Panel title="Recent activity" style={cell} />
      <Panel title="Active Sparks" highlighted style={cell} />
      <Panel title="Sync complete" status="ok" style={cell} />
      <Panel title="Deployed Implants" style={cell} />
      <Panel title="Verified Sigils" status="ok" style={cell} />
      <Panel title="Connection error" status="error" style={cell} />
      <Panel title="Module unavailable" disabled style={cell} />
      <Panel title="System warnings" status="warn" style={wide} />
    </div>
  );
}
