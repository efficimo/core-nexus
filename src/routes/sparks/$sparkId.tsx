import { sparkQueryOptions } from "@core-nexus/data/queries";
import { Badge, EmptyState, Panel, SparksIcon, Tag } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { statusVariant } from "./-variants";

export const Route = createFileRoute("/sparks/$sparkId")({
  loader: ({ context: { queryClient }, params: { sparkId } }) =>
    queryClient.ensureQueryData(sparkQueryOptions(sparkId)),
  component: SparkDetail,
});

function SparkDetail() {
  const { sparkId } = Route.useParams();
  const { data: spark } = useSuspenseQuery(sparkQueryOptions(sparkId));

  if (!spark) {
    return <EmptyState label="Spark not found." icon={<SparksIcon />} />;
  }

  return (
    <Panel title={spark.name}>
      <div className="flex flex-col gap-3 text-[18px] leading-snug">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={statusVariant[spark.status]}>{spark.status}</Badge>
        </div>
        <p>{spark.description}</p>
        {spark.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {spark.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
