import "@core-nexus/ds/styles.css";
import { loadFonts, ToastRegion } from "@core-nexus/ds";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { checkBuildVersion } from "./boot";
import { RouteError, RoutePending } from "./components/layout/RouteStates";
import { routeTree } from "./routeTree.gen";
import { AppPixelStyle } from "./store/phosphor";

window.addEventListener("vite:preloadError", () => {
  window.location.reload();
});

await checkBuildVersion();
void loadFonts();
const queryClient = new QueryClient();

const basepath = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
const router = createRouter({
  routeTree,
  basepath,
  context: { queryClient },
  defaultPendingComponent: RoutePending,
  defaultErrorComponent: RouteError,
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
      {/* The one toast region of the app, outside the router: a toast
          survives a page change, and toast() works from anywhere, a
          component or not (Toast.tsx). */}
      <ToastRegion />
    </AppPixelStyle>
  </StrictMode>,
);
