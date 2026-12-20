import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import type { ReactElement } from "react";
import { Sidebar } from "./Sidebar";

const PATHS = ["/", "/architects", "/sparks", "/implants", "/sigils", "/missions"] as const;

// A memory router holding the app's top-level paths: the real <Link>s, with
// the aria-current the router sets on the current one.
function SidebarAt({ path }: { path: string }): ReactElement {
  const root = createRootRoute({
    component: () => (
      <div className="grid grid-cols-[240px] h-[420px] pframe">
        <Sidebar />
        <Outlet />
      </div>
    ),
  });
  const routes = PATHS.map((p) => createRoute({ getParentRoute: () => root, path: p }));
  const router = createRouter({
    routeTree: root.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return <RouterProvider router={router} />;
}

const meta = {
  title: "Core Nexus/Layout/Sidebar",
  component: SidebarAt,
  args: { path: "/sigils" },
  argTypes: { path: { control: "inline-radio", options: PATHS } },
  parameters: {
    docs: {
      description: {
        component:
          "Navigation: hover, keyboard focus and the current page (aria-current) invert the entry with the shared `pinv-interactive` rule.",
      },
    },
  },
} satisfies Meta<typeof SidebarAt>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One entry active: the current route. */
export const Active: Story = {};
