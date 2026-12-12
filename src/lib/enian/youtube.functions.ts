import { cachedFeed, fetchFeed } from "./feed";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { XMLParser } from "fast-xml-parser";

const CHANNEL_ID = "UC59PKXHHazdIDsLn-9EJ6jQ";
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

export type YouTubeVideo = {
  id: string;
  title: string;
  url: string;
  publishedAt: string;
  thumbnail: string;
};

type ParsedYouTubeEntry = {
  "yt:videoId"?: unknown;
  title?: unknown;
  published?: unknown;
};

const readFeed = cachedFeed(async () => {
  const xml = await fetchFeed(FEED_URL, 2600);
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  });
  const data = parser.parse(xml);
  const entries = data?.feed?.entry;
  if (!entries) return [];
  const list = Array.isArray(entries) ? entries : [entries];

  const videos: YouTubeVideo[] = list
    .slice(0, 6)
    .map((e: ParsedYouTubeEntry) => {
      const videoId = String(e["yt:videoId"] ?? "");
      return {
        id: videoId,
        title: String(e.title ?? "").trim(),
        url: `https://www.youtube.com/watch?v=${videoId}`,
        publishedAt: String(e.published ?? ""),
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      };
    })
    .filter((v) => v.id);

  return videos.filter((item) => item.title.trim());
});
export const getYouTubeVideos = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { items, stale } = await readFeed();
    setResponseHeaders(
      new Headers({ "Cache-Control": stale ? "no-store" : "public, max-age=60, s-maxage=300" }),
    );
    return { videos: items, source: "rss" as const, stale };
  } catch {
    setResponseHeaders(new Headers({ "Cache-Control": "no-store" }));
    return { videos: [], source: "fallback" as const, stale: false };
  }
});
