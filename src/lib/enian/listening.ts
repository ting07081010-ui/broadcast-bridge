import type { Episode } from "./episodes.functions.ts";
import type { TopicSlug } from "../blog/types.ts";

export const channels: Record<TopicSlug, RegExp> = {
  body: /身體|健康|睡眠|飲食|失眠|好好休息|運動|呼吸|長壽/,
  mood: /心情|心理|焦慮|情緒|快樂|壓力|憂鬱|幸福|果決溝通|心智成長|自我探索/,
  spirit: /靈命|靈性|教會|遇見神|與神互動|信仰|聖經|上帝|耶穌|基督|禱告/,
  family: /家庭|夫妻|婚姻|親子|父母|孩子|童年|兒童|教養/,
  work: /事業|職場|工作|領導|管理|商業|創業|效率|生涯規劃|人生設計|知識資本|超男進化論/,
  society: /社會|科技|資安|資訊安全|人工智慧|AI|詐騙|文化資本|慣習|網路|手機/i,
};
export function tagsFor(text: string) {
  return (Object.keys(channels) as TopicSlug[]).filter((k) => channels[k].test(text));
}
export function numberLabel(e: Episode) {
  return [
    e.season ? "S" + e.season : "",
    e.episodeNumber ? "EP" + String(e.episodeNumber).padStart(3, "0") : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function matches(e: Episode, q: string) {
  const haystack = [numberLabel(e), e.title, e.keywords, e.description]
    .join(" ")
    .normalize("NFKC")
    .toLowerCase();
  return q
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((part) => haystack.includes(part));
}
export function resumePosition(saved: unknown, total: number) {
  return typeof saved === "number" && Number.isFinite(saved) && saved > 0 && saved < total - 3
    ? saved
    : 0;
}
export function clock(value: number) {
  const secs = Math.max(0, Math.floor(value));
  return Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
}
export type Marks = { favorite?: boolean; later?: boolean; seconds?: number; updated?: number };
export type Shelf = Record<string, Marks>;
export function parseShelf(value: string | null): Shelf {
  try {
    const data = JSON.parse(value || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).flatMap(([key, entry]) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
        const m = entry as Marks;
        return [
          [
            key,
            {
              favorite: m.favorite === true,
              later: m.later === true,
              seconds: resumePosition(m.seconds, Infinity),
              updated: typeof m.updated === "number" ? m.updated : 0,
            },
          ],
        ];
      }),
    );
  } catch {
    return {};
  }
}
