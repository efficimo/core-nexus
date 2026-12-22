import { ImplantIcon } from "@core-nexus/components/ImplantIcon";
import { RouteNotFound } from "@core-nexus/components/layout/RouteStates";
import { implantQueryOptions } from "@core-nexus/data/queries";
import { Panel, Tag } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import type { ComponentType } from "react";
import { lazy, Suspense } from "react";

const implantModules = import.meta.glob("../../implants/*/index.tsx");
const appCache = new Map<string, ComponentType>();

function loadApp(implantId: string): ComponentType | null {
  const key = `../../implants/${implantId}/index.tsx`;
  if (!implantModules[key]) return null;
  if (!appCache.has(key)) {
    const load = implantModules[key] as () => Promise<{ default: ComponentType }>;
    const app = lazy(() =>
      load().catch((e: unknown) => {
        // A failed load is not kept: Retry asks for the file again.
        appCache.delete(key);
        throw e;
      }),
    );
    appCache.set(key, app);
  }
  return appCache.get(key)!;
}

export const Route = createFileRoute("/implants/$implantId")({
  loader: async ({ context: { queryClient }, params: { implantId } }) => {
    const implants = await queryClient.ensureQueryData(implantQueryOptions(implantId));
    if (!Object.hasOwn(implants, implantId) && !loadApp(implantId)) throw notFound();
  },
  component: ImplantDetail,
});

function ImplantDetail() {
  const { implantId } = Route.useParams();
  const { data: implant } = useSuspenseQuery(implantQueryOptions(implantId));

  const App = loadApp(implantId);
  if (App)
    return (
      <Suspense fallback={null}>
        <App />
      </Suspense>
    );

  if (!implant) return <RouteNotFound />;

  return (
    <Panel title={implant.name}>
      <div className="flex flex-col gap-3 text-[18px] leading-snug">
        <ImplantIcon icon={implant.icon} box={48} />
        <p>{implant.description}</p>
        {implant.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {implant.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
