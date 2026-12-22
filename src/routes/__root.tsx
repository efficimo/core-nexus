import { AppShell } from "@core-nexus/components/layout/AppShell";
import { ToastRegion } from "@core-nexus/ds";
import { LocalStorage } from "@efficimo/storage";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: ({ location }) => {
    if (!location.pathname.startsWith("/login") && !LocalStorage.get("#core-nexus/data-key")) {
      throw redirect({ to: "/login" });
    }
  },
  component: RootComponent,
});

function RootComponent() {
  const location = useLocation();
  const isLogin = location.pathname.startsWith("/login");

  return (
    <>
      {isLogin ? (
        <Outlet />
      ) : (
        <AppShell>
          <Outlet />
        </AppShell>
      )}
      {/* The one region of the app: toast(), from any page, shows here. */}
      <ToastRegion />
      <TanStackRouterDevtools />
    </>
  );
}
