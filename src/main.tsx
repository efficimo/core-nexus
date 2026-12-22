import "@core-nexus/ds/styles.css";
import { loadFonts } from "@core-nexus/ds";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { checkBuildVersion, reloadForMissingChunk } from "./boot";
import { RouteError, RouteNotFound, RoutePending } from "./components/layout/RouteStates";
import { routeTree } from "./routeTree.gen";
import { AppPixelStyle } from "./store/phosphor";

window.addEventListener("vite:preloadError", reloadForMissingChunk);

await checkBuildVersion(import.meta.env.BASE_URL);
void loadFonts();
const queryClient = new QueryClient();

const basepath = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
const router = createRouter({
  routeTree,
  basepath,
  context: { queryClient },
  defaultPendingComponent: RoutePending,
  defaultErrorComponent: RouteError,
  defaultNotFoundComponent: RouteNotFound,
  // Dither fade between pages (global.css, "Motion"), via the View Transitions API.
  defaultViewTransition: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Stepped corners and hatching: the default style, set on the root
        and handed to the components; the phosphor the user chose. */}
    <AppPixelStyle>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </AppPixelStyle>
  </StrictMode>,
);
