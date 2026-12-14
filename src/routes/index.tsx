import { useState, useEffect } from "react";
import { podcastMeta } from "@/lib/enian/share";
import { getLandingPosts } from "@/lib/blog/posts.functions";
import { createFileRoute } from "@tanstack/react-router";
import EnianLanding from "@/components/enian/EnianLanding";
import { getEpisodes, retryEpisodes } from "@/lib/enian/episodes.functions";

import { PODCAST, PLATFORMS } from "@/lib/enian/constants";

const SEO_TITLE = "E 人 I 碎念｜科技、信仰、家庭與生活觀察 Podcast";
const SEO_DESC =
  "《E 人 I 碎念》每週更新一集，聊科技宅文化、資安、基督信仰、家庭與社會時事，用專業中帶點詼諧的方式，陪你一起思考生活大小事。";
const SITE_URL = "https://emting.life/";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [episodes, posts] = await Promise.all([getEpisodes(), getLandingPosts().catch(() => [])]);

    return { ...episodes, posts };
  },
  head: () => ({
    meta: podcastMeta(SEO_TITLE, SEO_DESC, SITE_URL),
    links: [{ rel: "canonical", href: SITE_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "PodcastSeries",
          name: PODCAST.name,
          description: SEO_DESC,
          inLanguage: "zh-TW",
          url: SITE_URL,
          image: new URL(PODCAST.avatarUrl, SITE_URL).href,
          author: { "@type": "Person", name: PODCAST.hostName },
          sameAs: PLATFORMS.map((p) => p.url),
          ...(PODCAST.rssFeedUrl ? { webFeed: PODCAST.rssFeedUrl } : {}),
        }),
      },
    ],
  }),
  component: Index,
});

function Index() {
  const initial = Route.useLoaderData();
  const [recovered, setRecovered] = useState<Awaited<ReturnType<typeof retryEpisodes>>>();
  useEffect(() => {
    if (initial.source === "rss") return;
    let active = true;
    retryEpisodes()
      .then((feed) => {
        if (active && feed.source === "rss") setRecovered(feed);
      })
      .catch(() => {
        /* Keep the listening platforms available. */
      });
    return () => {
      active = false;
    };
  }, [initial.source]);
  const { choices, episodes, source, stale } =
    initial.source === "rss" ? initial : (recovered ?? initial);
  const posts = initial.posts;
  return (
    <EnianLanding
      stale={stale}
      choices={choices}
      episodes={episodes}
      source={source}
      posts={posts}
    />
  );
}
