import type { TopicSlug } from "../blog/types.ts";

export function coverUrl(key: TopicSlug | "studio" | "journal") {
  return "https://emting.life/share/" + key + ".jpg";
}
export function podcastMeta(
  title: string,
  description: string,
  url: string,
  image = coverUrl("studio"),
) {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
  ];
}
