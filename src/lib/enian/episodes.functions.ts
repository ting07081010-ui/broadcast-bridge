import { fetchFeed } from "./feed";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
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
};

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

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

export const getEpisodes = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ episodes: Episode[]; source: "rss" | "fallback"; error?: string }> => {
    const url = PODCAST.rssFeedUrl;
    if (!url) {
      return { episodes: [], source: "fallback" };
    }

    try {
      setResponseHeaders(new Headers({ "Cache-Control": "public, max-age=300, s-maxage=300" }));

      const xml = await fetchFeed(url);
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: "@_",
      });
      const data = parser.parse(xml);
      const items = data?.rss?.channel?.item;
      if (!items) {
        return { episodes: [], source: "fallback", error: "no items" };
      }
      const list = Array.isArray(items) ? items : [items];

      const episodes: Episode[] = list.slice(0, 8).map((item: ParsedEpisodeItem, idx: number) => {
        const audioUrl = getEnclosureUrl(item.enclosure);
        const rawDesc = item["itunes:summary"] ?? item.description ?? item["content:encoded"] ?? "";
        return {
          id: getGuidValue(item.guid) ?? String(item.link ?? `ep-${idx}`),
          title: String(item.title ?? "").trim(),
          description: stripHtml(String(rawDesc)).slice(0, 160),
          pubDate: String(item.pubDate ?? ""),
          link: String(item.link ?? audioUrl ?? "#"),
          audioUrl,
          durationSec: parseDuration(item["itunes:duration"]),
          episodeNumber: item["itunes:episode"] ? Number(item["itunes:episode"]) : undefined,
        };
      });

      return { episodes, source: "rss" };
    } catch (err) {
      console.error("RSS parse error:", err);
      return {
        episodes: [],
        source: "fallback",
        error: err instanceof Error ? err.message : "unknown",
      };
    }
  },
);
