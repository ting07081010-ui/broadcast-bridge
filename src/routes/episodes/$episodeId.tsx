import { callback } from "@/lib/enian/callback";
import { coverUrl, podcastMeta } from "@/lib/enian/share";
import { coverTopic } from "@/lib/enian/editions";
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
    if (!ep) return { meta: [{ name: "robots", content: "noindex" }] };
    const url = "https://emting.life/episodes/" + encodeURIComponent(ep.id);
    const custom = ep.id === callback.id;
    const title = (custom ? callback.title : ep.title) + "｜E 人 I 碎念";
    const description = custom
      ? callback.description
      : Array.from(ep.description || ep.title)
          .slice(0, 150)
          .join("");
    const image = coverUrl(coverTopic(ep) ?? "studio");
    return {
      meta: podcastMeta(title, description, url, image),
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "PodcastEpisode",
            name: ep.title,
            alternateName: custom ? callback.title : undefined,
            url,
            description,
            image,
            inLanguage: "zh-TW",
            episodeNumber: ep.episodeNumber,
            partOfSeries: {
              "@type": "PodcastSeries",
              name: "E 人 I 碎念",
              url: "https://emting.life/",
            },
          }).replace(/</g, "\\u003c"),
        },
      ],
    };
  },
  component: function EpisodeRoute() {
    return <EpisodePage {...Route.useLoaderData()} />;
  },
});
