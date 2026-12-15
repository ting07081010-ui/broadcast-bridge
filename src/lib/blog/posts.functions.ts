import { detectInternalContamination } from "./contamination";
import { readingCopy } from "./reading-copy.server";
import { companion, readerBlocks, readerEdition, isCallbackPost } from "./editorial";
import { latestUpdatesBy } from "./sitemap";
import { createServerFn } from "@tanstack/react-start";
import snapshotJson from "@/content/blog/snapshot.json";
import {
  adjacentPosts,
  groupByMonth,
  isPublic,
  pickFeature,
  relatedPosts,
  postPath,
  sortNewestFirst,
  tableOfContents,
  toSummary,
  weekDays,
  weekIndex,
  type Feature,
  type MonthGroup,
  type WeekDay,
} from "./posts";
import { addDays, isoWeekKey, taipeiDate, weekKeyToMonday, weekStart } from "./time";
import { TOPIC_SLUGS } from "./types";
import type { BlogSnapshot, Post, PostSummary, TopicSlug } from "./types";

const LATEST_LIMIT = 10;
// Snapshot objects are immutable and reused across requests.
const copies = new WeakMap<Post, ReturnType<typeof readingCopy>>();
function copyFor(post: Post) {
  if (!copies.has(post)) copies.set(post, readingCopy(post));
  return copies.get(post)!;
}
function readerSummary(post: Post) {
  return toSummary(copyFor(post).post);
}
const reviewed = new WeakMap<Post, boolean>();
function indexable(p: Post) {
  if (p.source === "fixture") return false;
  if (!reviewed.has(p)) reviewed.set(p, !detectInternalContamination(p).contaminated);
  return reviewed.get(p)!;
}
function picksForIndex(posts: Post[], limit: number) {
  const picks: Post[] = [];
  for (const post of posts) {
    if (indexable(post)) picks.push(post);
    if (picks.length === limit) break;
  }
  return picks;
}
const raw = snapshotJson as unknown as BlogSnapshot;
const snapshot = { ...raw, posts: raw.posts.map(readerEdition) };
export function callbackReadings() {
  const now = new Date();
  return snapshot.posts
    .filter((p) => isCallbackPost(p.id) && isPublic(p, now) && indexable(p))
    .map(toSummary);
}

/**
 * 所有通過發布閘門的文章，新到舊。
 * 測試稿只在開發模式以動態 import 載入，正式 build 會把這段整個移除。
 */
async function loadPublicPosts(now: Date): Promise<Post[]> {
  const posts: Post[] = [...snapshot.posts];
  if (import.meta.env.DEV) {
    const { FIXTURE_POSTS } = await import("@/content/blog/fixtures");
    posts.push(...FIXTURE_POSTS);
  }
  return sortNewestFirst(posts.filter((post) => isPublic(post, now)));
}

// Only called from a server handler, reuse the same publication rules as article routes.
export function companionFor(topic: TopicSlug) {
  return companion(snapshot.posts, topic, new Date());
}

export type BlogIndex = {
  today: string;
  /** 本週的 ISO 週碼，用來連到週索引。 */
  weekKey: string;
  feature: Feature | null;
  week: WeekDay[];
  latest: PostSummary[];
  indexableLatest: Pick<PostSummary, "title" | "path">[];
};

export const getBlogIndex = createServerFn({ method: "GET" }).handler(
  async (): Promise<BlogIndex> => {
    const now = new Date();
    const posts = await loadPublicPosts(now);
    const summaries = posts.filter((p) => p.source === "fixture" || indexable(p)).map(toSummary);
    const feature = pickFeature(summaries, now);
    return {
      today: taipeiDate(now),
      weekKey: isoWeekKey(taipeiDate(now)),
      feature,
      indexableLatest: picksForIndex(posts, LATEST_LIMIT).map((p) => ({
        title: p.title,
        path: postPath(p),
      })),
      week: weekDays(summaries, now),
      // 已在精選出現的那一篇不重複列出
      latest: summaries.filter((post) => post.id !== feature?.post.id).slice(0, LATEST_LIMIT),
    };
  },
);

export type PostPage = {
  anchor?: string;
  notice?: string;
  contaminated: boolean;
  post: Post;
  summary: PostSummary;
  toc: { id: string; text: string }[];
  newer?: PostSummary;
  older?: PostSummary;
  related: PostSummary[];
};

export const getPostPage = createServerFn({ method: "GET" })
  .inputValidator((path: string) => path)
  .handler(async ({ data: path }): Promise<PostPage | null> => {
    const posts = await loadPublicPosts(new Date());
    const post = posts.find((candidate) => postPath(candidate) === path);
    if (!post) return null;
    const copy = copyFor(post);
    const { anchor, blocks } = readerBlocks(copy.post);
    const summary = toSummary(copy.post);
    const navigation = posts.filter((p) => p === post || indexable(p)).map(toSummary);
    return {
      post: { ...post, blocks },
      notice: copy.notice,
      anchor,
      contaminated: post.source === "notion" && !indexable(post),
      summary,
      toc: tableOfContents(blocks),
      ...adjacentPosts(navigation, path),
      related: relatedPosts(
        isCallbackPost(post.id)
          ? [...navigation].sort(
              (a, b) => Number(isCallbackPost(b.id)) - Number(isCallbackPost(a.id)),
            )
          : navigation,
        summary,
      ),
    };
  });

export type TopicPage = { topic: TopicSlug; posts: PostSummary[] };

export const getTopicPage = createServerFn({ method: "GET" })
  .inputValidator((topic: string) => topic)
  .handler(async ({ data: topic }): Promise<TopicPage | null> => {
    // 只有六個主題有頁面；rest 是週索引的標記，不是第七個主題
    if (!TOPIC_SLUGS.includes(topic as TopicSlug)) return null;
    const posts = await loadPublicPosts(new Date());
    return {
      topic: topic as TopicSlug,
      posts: posts
        .filter((post) => post.topic === topic && (post.source === "fixture" || indexable(post)))
        .map(toSummary),
    };
  });

export type ArchivePage = { groups: MonthGroup[] };

export const getArchivePage = createServerFn({ method: "GET" }).handler(
  async (): Promise<ArchivePage> => {
    const posts = await loadPublicPosts(new Date());
    return { groups: groupByMonth(posts.map(readerSummary)) };
  },
);

export type WeekPage = {
  weekKey: string;
  monday: string;
  days: WeekDay[];
  isCurrentWeek: boolean;
  /** 有更早的文章才提供上一週連結，避免無限往前的空頁。 */
  previousKey: string | null;
  /** 不提供未來週的連結。 */
  nextKey: string | null;
};

export const getWeekPage = createServerFn({ method: "GET" })
  .inputValidator((weekKey: string) => weekKey)
  .handler(async ({ data: weekKey }): Promise<WeekPage | null> => {
    const monday = weekKeyToMonday(weekKey);
    if (!monday) return null;
    const now = new Date();
    const currentMonday = weekStart(taipeiDate(now));
    // 未來的週還不存在
    if (monday > currentMonday) return null;
    const summaries = (await loadPublicPosts(now)).map(readerSummary);
    return {
      weekKey,
      monday,
      days: weekIndex(summaries, monday),
      isCurrentWeek: monday === currentMonday,
      previousKey: summaries.some((post) => post.date < monday)
        ? isoWeekKey(addDays(monday, -7))
        : null,
      nextKey: monday < currentMonday ? isoWeekKey(addDays(monday, 7)) : null,
    };
  });

/**
 * sitemap 用：只含真實已發布文章衍生的網址，測試稿即使在開發模式也排除。
 * 沒有文章的主題頁與週索引不列入。
 */
export async function listSitemapPaths(): Promise<{ path: string; updatedAt: string }[]> {
  const posts = (await loadPublicPosts(new Date())).filter((post) => post.source !== "fixture");
  if (posts.length === 0) return [];
  const latest = latestUpdatesBy(posts, () => "all")[0][1];
  const newestBy = (key: (post: Post) => string) => latestUpdatesBy(posts, key);
  return [
    { path: "/blog", updatedAt: latest },
    { path: "/blog/archive", updatedAt: latest },
    ...newestBy((post) => post.topic).map(([topic, updatedAt]) => ({
      path: `/blog/topic/${topic}`,
      updatedAt,
    })),
    ...newestBy((post) => isoWeekKey(post.date)).map(([week, updatedAt]) => ({
      path: `/blog/week/${week}`,
      updatedAt,
    })),
    ...posts
      .filter(indexable)
      .map((post) => ({ path: `/blog/posts/${postPath(post)}`, updatedAt: post.updatedAt })),
  ];
}

// No personal history in the request. Join with this public index in the browser.
export const getReadingIndex = createServerFn({ method: "GET" }).handler(async () =>
  (await loadPublicPosts(new Date()))
    .filter((p) => p.source === "notion")
    .map((p) => ({ id: p.id, title: p.title, topic: p.topic, path: postPath(p) })),
);
export const getLandingPosts = createServerFn({ method: "GET" }).handler(async () =>
  picksForIndex(await loadPublicPosts(new Date()), 4).map(toSummary),
);
