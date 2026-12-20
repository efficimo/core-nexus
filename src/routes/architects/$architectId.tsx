import { RarityBadge } from "@core-nexus/components/domain";
import { ArchitectesIcon } from "@core-nexus/components/icons/navIcons";
import { architectQueryOptions, sigilsByArchitectQueryOptions } from "@core-nexus/data/queries";
import { EmptyState, ListRow, Panel, Tag } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/architects/$architectId")({
  loader: ({ context: { queryClient }, params: { architectId } }) =>
    Promise.all([
      queryClient.ensureQueryData(architectQueryOptions(architectId)),
      queryClient.ensureQueryData(sigilsByArchitectQueryOptions(architectId)),
    ]),
  component: ArchitectDetail,
});

function ArchitectDetail() {
  const { architectId } = Route.useParams();
  const { data: architect } = useSuspenseQuery(architectQueryOptions(architectId));
  const { data: sigils } = useSuspenseQuery(sigilsByArchitectQueryOptions(architectId));

  if (!architect) {
    return <EmptyState label="Architect not found." icon={<ArchitectesIcon />} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel title={architect.name} highlighted>
        <div className="flex flex-col gap-3 text-[18px] leading-snug">
          <div className="flex items-center gap-2 flex-wrap">
            <Tag>{architect.class}</Tag>
            <Tag variant="outline">Niveau {architect.level}</Tag>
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
