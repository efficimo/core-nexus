import { RarityBadge } from "@core-nexus/components/domain";
import { RouteNotFound } from "@core-nexus/components/layout/RouteStates";
import { architectQueryOptions, sigilsByArchitectQueryOptions } from "@core-nexus/data/queries";
import { ListRow, Panel, Tag } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/architects/$architectId")({
  loader: async ({ context: { queryClient }, params: { architectId } }) => {
    const [architects] = await Promise.all([
      queryClient.ensureQueryData(architectQueryOptions(architectId)),
      queryClient.ensureQueryData(sigilsByArchitectQueryOptions(architectId)),
    ]);
    if (!Object.hasOwn(architects, architectId)) throw notFound();
  },
  component: ArchitectDetail,
});

function ArchitectDetail() {
  const { architectId } = Route.useParams();
  const { data: architect } = useSuspenseQuery(architectQueryOptions(architectId));
  const { data: sigils } = useSuspenseQuery(sigilsByArchitectQueryOptions(architectId));

  // The loader has checked it; the data may have changed since.
  if (!architect) return <RouteNotFound />;

  return (
    <div className="flex flex-col gap-4">
      <Panel title={architect.name} highlighted>
        <div className="flex flex-col gap-3 text-[18px] leading-snug">
          <div className="flex items-center gap-2 flex-wrap">
            <Tag>{architect.class}</Tag>
            <Tag variant="outline">Level {architect.level}</Tag>
          </div>
          <p className="italic">{architect.title}</p>
          <p>{architect.lore}</p>
          {architect.quote && <p className="opacity-80">« {architect.quote} »</p>}
          {architect.skills.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {architect.skills.map((s) => (
                <Tag key={s.skillId}>
                  {s.skillId} {s.level}
                </Tag>
              ))}
            </div>
          )}
        </div>
      </Panel>

      {sigils.length > 0 && (
        <Panel title="Sigils" flush>
          {sigils.map((sigil) => (
            <ListRow
              key={sigil.id}
              label={`${sigil.icon} ${sigil.name}`}
              sub={sigil.description}
              aside={<RarityBadge rarity={sigil.rarity} />}
            />
          ))}
        </Panel>
      )}
    </div>
  );
}
