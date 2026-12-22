import { RouteNotFound } from "@core-nexus/components/layout/RouteStates";
import { sparkQueryOptions } from "@core-nexus/data/queries";
import { Panel, Tag } from "@core-nexus/ds";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { sparkTag } from "./-variants";

export const Route = createFileRoute("/sparks/$sparkId")({
  loader: async ({ context: { queryClient }, params: { sparkId } }) => {
    const sparks = await queryClient.ensureQueryData(sparkQueryOptions(sparkId));
    if (!Object.hasOwn(sparks, sparkId)) throw notFound();
  },
  component: SparkDetail,
});

function SparkDetail() {
  const { sparkId } = Route.useParams();
  const { data: spark } = useSuspenseQuery(sparkQueryOptions(sparkId));

  // The loader has checked it; the data may have changed since.
  if (!spark) return <RouteNotFound />;

  return (
    <Panel title={spark.name}>
      <div className="flex flex-col gap-3 text-[18px] leading-snug">
        <div className="flex items-center gap-2 flex-wrap">
          <Tag {...sparkTag[spark.status]}>{spark.status}</Tag>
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
