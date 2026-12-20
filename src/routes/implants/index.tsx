import { implantsQueryOptions } from "@core-nexus/data/queries";
import { HexIcon, ImplantsIcon, ListRow, Panel } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/implants/")({
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(implantsQueryOptions()),
  component: ImplantsIndex,
});

function ImplantsIndex() {
  const { data: implants } = useSuspenseQuery(implantsQueryOptions());

  return (
    <Panel
      title="Implants"
      flush
      empty={
        implants.length === 0 ? { label: "No Implant yet.", icon: <ImplantsIcon /> } : undefined
      }
    >
      {implants.map((implant) => (
        <ListRow
          key={implant.id}
          label={implant.name}
          sub={implant.description}
          icon={implant.icon ? <HexIcon def={implant.icon} className="size-8" /> : undefined}
          asChild
        >
          <Link to="/implants/$implantId" params={{ implantId: implant.id }} />
        </ListRow>
      ))}
    </Panel>
  );
}
