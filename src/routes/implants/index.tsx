import { ImplantIcon } from "@core-nexus/components/ImplantIcon";
import { ImplantsIcon } from "@core-nexus/components/icons/navIcons";
import { implantsQueryOptions } from "@core-nexus/data/queries";
import { ListRow, Panel } from "@core-nexus/ds";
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
          icon={<ImplantIcon icon={implant.icon} box={32} />}
          asChild
        >
          <Link to="/implants/$implantId" params={{ implantId: implant.id }} />
        </ListRow>
      ))}
    </Panel>
  );
}
