import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { getEpisode } from "@/lib/enian/episodes.functions";
import { EpisodePage } from "@/components/enian/Archive";
export const Route = createFileRoute("/episodes/$episodeId")({
  loader: async ({ params }) => {
    const result = await getEpisode({ data: params.episodeId });
    if (!result.episode && result.source === "rss" && !result.stale) throw notFound();
    return result;
  },
  notFoundComponent: () => (
    <main id="main" className="p-12">
      <h1>找不到這一集</h1>
      <Link to="/episodes" className="text-accent">
        回到所有單集
      </Link>
    </main>
  ),
  head: ({ loaderData }) => {
    const ep = loaderData?.episode;
    return ep
      ? {
          meta: [
            { title: ep.title + "｜E 人 I 碎念" },
            { name: "description", content: ep.description.slice(0, 150) },
          ],
          links: [
            { rel: "canonical", href: "https://emting.life/episodes/" + encodeURIComponent(ep.id) },
          ],
        }
      : { meta: [{ name: "robots", content: "noindex" }] };
  },
  component: function EpisodeRoute() {
    return <EpisodePage {...Route.useLoaderData()} />;
  },
});
