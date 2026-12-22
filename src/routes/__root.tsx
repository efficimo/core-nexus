import { AppShell } from "@core-nexus/components/layout/AppShell";
import { sectionOf } from "@core-nexus/components/layout/nav";
import { usePage } from "@core-nexus/components/layout/usePage";
import { isSignedIn, watchSignOut } from "@core-nexus/data/session";
import { ToastRegion } from "@core-nexus/ds";
import { clearAppKeys } from "@core-nexus/storage/sections";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet, redirect, useRouter } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { useEffect } from "react";
import { returnPath } from "./-returnTo";

const isLogin = (pathname: string) => /^\/login(\/|$)/.test(pathname);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ location }) => {
    if (isLogin(location.pathname) || (await isSignedIn())) return;
    const back = returnPath(location.href);
    throw redirect({ to: "/login", search: back ? { redirect: back } : {}, replace: true });
  },
  component: RootComponent,
});

function RootComponent() {
  const { pathname, unknown } = usePage();
  const login = isLogin(pathname);
  const router = useRouter();
  const { queryClient } = Route.useRouteContext();

  const name = login ? "Sign in" : unknown ? "Not found" : sectionOf(pathname)?.label;
  useEffect(() => {
    document.title = name ? `${name} · Core Nexus` : "Core Nexus";
  }, [name]);

  // Signed out in another tab: this one leaves its page too.
  useEffect(
    () =>
      watchSignOut(() => {
        queryClient.clear();
        clearAppKeys(sessionStorage);
        void router.invalidate();
      }),
    [queryClient, router],
  );

  return (
    <>
      {login ? (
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
