import { coverUrl } from "@/lib/enian/share";
import { createFileRoute } from "@tanstack/react-router";
import BlogHome from "@/components/blog/BlogHome";
import { getBlogIndex } from "@/lib/blog/posts.functions";
import { PODCAST } from "@/lib/enian/constants";

const SEO_TITLE = "每日碎念｜E 人 I 碎念";
const SEO_DESC = "《E 人 I 碎念》的文字版，從身體、心情、靈命寫到家庭、事業與社會。";
const SITE_URL = "https://emting.life";
const PAGE_URL = `${SITE_URL}/blog`;
const OG_IMAGE = coverUrl("journal");

export const Route = createFileRoute("/blog/")({
  loader: () => getBlogIndex(),
  head: ({ loaderData }) => ({
    meta: [
      { title: SEO_TITLE },
      { name: "description", content: SEO_DESC },
      { property: "og:title", content: SEO_TITLE },
      { property: "og:description", content: SEO_DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SEO_TITLE },
      { name: "twitter:description", content: SEO_DESC },
      { name: "twitter:image", content: OG_IMAGE },
      // 還沒有任何公開文章時不讓搜尋引擎收錄空頁
      ...(loaderData?.feature ? [] : [{ name: "robots", content: "noindex" }]),
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: SEO_TITLE,
          url: PAGE_URL,
          inLanguage: "zh-TW",
          mainEntity: {
            "@type": "ItemList",
            itemListElement: (loaderData?.indexableLatest ?? []).map((post, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: post.title,
              url: `${SITE_URL}/blog/posts/${post.path}`,
            })),
          },
          breadcrumb: {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: PODCAST.name, item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "每日碎念", item: PAGE_URL },
            ],
          },
        }).replaceAll("<", "\\u003c"),
      },
    ],
  }),
  component: BlogIndexPage,
});

function BlogIndexPage() {
  return <BlogHome index={Route.useLoaderData()} />;
}
