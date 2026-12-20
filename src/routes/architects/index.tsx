import { ArchitectesIcon } from "@core-nexus/components/icons/navIcons";
import { architectsQueryOptions } from "@core-nexus/data/queries";
import { ListRow, Panel, Tag } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/architects/")({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(architectsQueryOptions()),
  component: ArchitectsIndex,
});

function ArchitectsIndex() {
  const { data: architects } = useSuspenseQuery(architectsQueryOptions());

  return (
    <Panel
      title="Architects"
      flush
      empty={
        architects.length === 0
          ? { label: "No Architect registered.", icon: <ArchitectesIcon /> }
          : undefined
      }
    >
      {architects.map((architect) => (
        <ListRow
          key={architect.id}
          label={architect.name}
          sub={architect.title}
          aside={<Tag>{architect.class}</Tag>}
          asChild
        >
          <Link to="/architects/$architectId" params={{ architectId: architect.id }} />
        </ListRow>
      ))}
    </Panel>
  );
}
