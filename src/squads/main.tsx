import "@core-nexus/ds/styles.css";
import { loadFonts } from "@core-nexus/ds";
import { AppPixelStyle } from "@core-nexus/store/phosphor";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { SquadsPage } from "./SquadsPage";
import { SQUADS } from "./squads";

void loadFonts();

// The page of its own entry (squad/index.html): no router, no session, no
// data to decrypt. It follows the phosphor chosen in the app.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppPixelStyle>
      <SquadsPage squads={SQUADS} />
    </AppPixelStyle>
  </StrictMode>,
);
