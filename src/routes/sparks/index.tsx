import { SparksIcon } from "@core-nexus/components/icons/navIcons";
import { sparksQueryOptions } from "@core-nexus/data/queries";
import { ListRow, Panel, Tag } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { sparkTag } from "./-variants";

export const Route = createFileRoute("/sparks/")({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(sparksQueryOptions()),
  component: SparksIndex,
});

function SparksIndex() {
  const { data: sparks } = useSuspenseQuery(sparksQueryOptions());

  return (
    <Panel
      title="Sparks"
      flush
      empty={sparks.length === 0 ? { label: "No Spark yet.", icon: <SparksIcon /> } : undefined}
    >
      {sparks.map((spark) => (
        <ListRow
          key={spark.id}
          label={spark.name}
          sub={spark.description}
          aside={<Tag {...sparkTag[spark.status]}>{spark.status}</Tag>}
          asChild
        >
          <Link to="/sparks/$sparkId" params={{ sparkId: spark.id }} />
        </ListRow>
      ))}
    </Panel>
  );
}
