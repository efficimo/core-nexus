import { RarityBadge } from "@core-nexus/components/domain";
import { SigilsIcon } from "@core-nexus/components/icons/navIcons";
import { sigilsQueryOptions } from "@core-nexus/data/queries";
import { ListRow, Panel } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sigils/")({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(sigilsQueryOptions()),
  component: SigilsIndex,
});

function SigilsIndex() {
  const { data: sigils } = useSuspenseQuery(sigilsQueryOptions());

  return (
    <Panel
      title="Sigils"
      flush
      empty={sigils.length === 0 ? { label: "No Sigil yet.", icon: <SigilsIcon /> } : undefined}
    >
      {sigils.map((sigil) => (
        <ListRow
          key={sigil.id}
          label={`${sigil.icon} ${sigil.name}`}
          sub={sigil.description}
          aside={<RarityBadge rarity={sigil.rarity} />}
        />
      ))}
    </Panel>
  );
}
