import { DirectivesView } from "@core-nexus/components/directives/DirectivesView";
import { completeYouTrackCallback } from "@core-nexus/integrations/youtrack";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/youtrack/callback")({
  component: YouTrackCallback,
});

/** Once per page load, StrictMode's second effect included: the code works only once. */
let pending: Promise<void> | null = null;

/** Hub's return: the code exchanged, then back to /directives, the code gone from the URL. */
function YouTrackCallback() {
  const navigate = useNavigate();
  useEffect(() => {
    pending ??= completeYouTrackCallback(window.location.search);
    pending.then(() => navigate({ to: "/directives", replace: true }));
  }, [navigate]);
  return <DirectivesView state={{ kind: "loading", label: "Connecting YouTrack" }} />;
}
