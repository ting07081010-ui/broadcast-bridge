import { createFileRoute } from "@tanstack/react-router";
import PodcastRecommendations from "@/components/enian/PodcastRecommendations";
import { podcastMeta } from "@/lib/enian/share";

const SEO_TITLE = "中文 Podcast 推薦｜科技、家庭、信仰與社會對談｜E 人 I 碎念";
const SEO_DESC =
  "從曼報到親子天下，依科技與商業、家庭與教養、信仰與生活、社會與對談找節目。每則附節目簡介、選聽建議與來源連結。";
const SITE_URL = "https://emting.life";
const PAGE_URL = `${SITE_URL}/podcast-recommendations`;

export const Route = createFileRoute("/podcast-recommendations")({
  head: () => ({
    meta: podcastMeta(SEO_TITLE, SEO_DESC, PAGE_URL),
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Podcast 推薦",
          description: SEO_DESC,
          url: PAGE_URL,
          inLanguage: "zh-TW",
          isPartOf: {
            "@type": "WebSite",
            name: "E 人 I 碎念",
            url: SITE_URL,
          },
        }),
      },
    ],
  }),
  component: PodcastRecommendationsPage,
});

function PodcastRecommendationsPage() {
  return <PodcastRecommendations />;
}
