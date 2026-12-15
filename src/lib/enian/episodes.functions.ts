import { callback } from "@/lib/enian/callback";
import { cachedFeed, fetchFeed, episodeExcerpt } from "./feed";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import { choosePicks, coverTopic, picks } from "./editions";
import { XMLParser } from "fast-xml-parser";
import { PODCAST } from "@/lib/enian/constants";

export type Episode = {
  id: string;
  title: string;
  description: string;
  pubDate: string;
  link: string;
  audioUrl?: string;
  durationSec?: number;
  episodeNumber?: number;
  season?: number;
  keywords?: string;
};

type ParsedEpisodeItem = {
  title?: unknown;
  description?: unknown;
  link?: unknown;
  pubDate?: unknown;
  guid?: unknown;
  enclosure?: unknown;
  "itunes:summary"?: unknown;
  "content:encoded"?: unknown;
  "itunes:duration"?: unknown;
  "itunes:episode"?: unknown;
  "itunes:season"?: unknown;
  "itunes:keywords"?: unknown;
};

function parseDuration(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return undefined;
  if (/^\d+$/.test(value)) return parseInt(value, 10);
  const parts = value.split(":").map((p) => parseInt(p, 10));
  if (parts.some(isNaN)) return undefined;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return undefined;
}

function getEnclosureUrl(enclosure: unknown): string | undefined {
  if (Array.isArray(enclosure)) {
    const firstItem = enclosure[0];
    if (typeof firstItem === "object" && firstItem !== null) {
      const url = (firstItem as Record<string, unknown>)["@_url"];
      return typeof url === "string" && url ? url : undefined;
    }
    return undefined;
  }

  if (typeof enclosure === "object" && enclosure !== null) {
    const url = (enclosure as Record<string, unknown>)["@_url"];
    return typeof url === "string" && url ? url : undefined;
  }

  return undefined;
}

function getGuidValue(guid: unknown): string | undefined {
  if (typeof guid === "string" && guid) return guid;
  if (typeof guid === "object" && guid !== null) {
    const text = (guid as Record<string, unknown>)["#text"];
    return typeof text === "string" && text ? text : undefined;
  }
  return undefined;
}

const readFeed = cachedFeed(async (timeoutMs = 9000) => {
  const xml = await fetchFeed(PODCAST.rssFeedUrl, timeoutMs);
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  });
  const data = parser.parse(xml);
  const items = data?.rss?.channel?.item;
  if (!items) {
    return [];
  }
  const list = Array.isArray(items) ? items : [items];

  const episodes: Episode[] = list.map((item: ParsedEpisodeItem) => {
    const audioUrl = getEnclosureUrl(item.enclosure);
    const rawDesc = item["itunes:summary"] ?? item.description ?? item["content:encoded"] ?? "";
    return {
      id: getGuidValue(item.guid) ?? String(item.link ?? audioUrl ?? ""),
      title: String(item.title ?? "").trim(),
      description: episodeExcerpt(String(rawDesc)),
      pubDate: String(item.pubDate ?? ""),
      link: String(item.link ?? audioUrl ?? "#"),
      audioUrl,
      durationSec: parseDuration(item["itunes:duration"]),
      season: Number(item["itunes:season"]) || undefined,
      keywords: String(item["itunes:keywords"] ?? ""),
      episodeNumber: item["itunes:episode"] ? Number(item["itunes:episode"]) : undefined,
    };
  });

  const seen = new Set<string>();
  return episodes.filter((item) => {
    if (!item.title || !item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
});
async function catalogue(timeoutMs?: number) {
  try {
    const { items, stale } = await readFeed(timeoutMs);
    setResponseHeaders(
      new Headers({ "Cache-Control": stale ? "no-store" : "public, max-age=60, s-maxage=300" }),
    );
    return { episodes: items, source: "rss" as const, stale };
  } catch {
    setResponseHeaders(new Headers({ "Cache-Control": "no-store" }));
    return { episodes: [], source: "fallback" as const, stale: false };
  }
}
async function homeFeed(timeoutMs: number) {
  const feed = await catalogue(timeoutMs);
  return {
    ...feed,
    choices: choosePicks(feed.episodes).map((p) => ({
      ...p,
      episode: { ...p.episode, description: "", keywords: "" },
    })),
    episodes: feed.episodes
      .slice(0, 8)
      .map((e) => ({ ...e, description: e.description.slice(0, 160) })),
  };
}
// Bound cold homepage waits. Only retry on the client if no usable cached feed exists.
export const getEpisodes = createServerFn({ method: "GET" }).handler(() => homeFeed(2200));
export const retryEpisodes = createServerFn({ method: "GET" }).handler(() => homeFeed(12000));
export const getArchive = createServerFn({ method: "GET" }).handler(async () => {
  const feed = await catalogue();
  return {
    ...feed,
    episodes: feed.episodes.map((e) => ({ ...e, description: e.description.slice(0, 160) })),
  };
});
export const getListeningPicks = createServerFn({ method: "GET" }).handler(async () => {
  const feed = await catalogue();
  return Object.fromEntries(
    picks.flatMap(({ id, topic }) => {
      const e = feed.episodes.find((item) => item.id === id);
      return e ? [[topic, { ...e, description: "", keywords: "" }]] : [];
    }),
  );
});
export const getEpisode = createServerFn({ method: "GET" })
  .inputValidator((id: string) => id)
  .handler(async ({ data }) => {
    const { episodes, source, stale } = await catalogue();
    const episode = episodes.find((e) => e.id === data);
    const topic = episode && coverTopic(episode);
    const readings =
      episode?.id === callback.id
        ? await import("../blog/posts.functions").then((m) => m.callbackReadings())
        : topic
          ? await import("../blog/posts.functions")
              .then((m) => {
                const post = m.companionFor(topic);
                return post ? [post] : [];
              })
              .catch(() => [])
          : [];
    return { episode, source, stale, readings };
  });
