import { detectInternalContamination } from "./contamination.ts";
import type { Post, TopicSlug } from "./types.ts";
import { isPublic, toSummary } from "./posts.ts";

export const editorial: Record<TopicSlug, { postId: string; intro: string }> = {
  body: {
    postId: "e3301eb7-6585-4d93-b491-5f21545d3dc5",
    intro: "昨晚睡足了，早上還是想再躺五分鐘？從起床到入睡，看看生物時鐘怎麼影響一天的節奏。",
  },
  mood: {
    postId: "738e1391-7032-4e21-8d50-9174e5358481",
    intro:
      "一句話在心裡重播了十幾次，越想越不安。這裡收著一些練習，陪你分辨眼前發生的事和腦中的劇本。",
  },
  spirit: {
    postId: "415ebb8a-c86a-8197-a8a7-fee16b9dc59f",
    intro: "帶著生活裡還沒想通的問題，回到經文裡。從《登山寶訓》出發，想想自己把安全感放在哪裡。",
  },
  family: {
    postId: "c8c792fc-f606-47f7-90da-a7ac884bd9a5",
    intro: "有時候，關係的轉折就在下一句話。從一場爭執之後怎麼開口，聊到我們對家人的期待。",
  },
  work: {
    postId: "409ebb8a-c86a-8118-8afc-e2c9a3470a41",
    intro: "當人人稱羨的好工作，離想過的生活越來越遠，該怎麼選？讀一段轉職故事，再聽聽放手的代價。",
  },
  society: {
    postId: "afa2b0ff-8a90-4c95-89c6-0caabe119f06",
    intro:
      "手機越來越懂我們，身邊的人呢？沿著演算法、社群與孤獨這條線，看看科技怎麼改變人與人的距離。",
  },
};
export function companion(posts: Post[], topic: TopicSlug, now: Date) {
  const post = posts.find(
    (p) =>
      p.id === editorial[topic].postId &&
      p.topic === topic &&
      p.source === "notion" &&
      isPublic(p, now),
  );
  return post && !detectInternalContamination(post).contaminated ? toSummary(post) : undefined;
}
export function readerBlocks(post: Post) {
  const [first] = post.blocks;
  if (
    post.blocks.length > 1 &&
    first?.type === "heading" &&
    !first.inlines.some((i) => i.href) &&
    first.inlines
      .map((i) => i.text)
      .join("")
      .trim() === post.title.trim()
  )
    return { anchor: first.id, blocks: post.blocks.slice(1) };
  return { anchor: undefined, blocks: post.blocks };
}

// The excerpt remains available for cards, metadata and archive search.
export function repeatsIntro(post: Post) {
  const first = post.blocks.find((b) => b.type === "paragraph");
  return (
    !!post.excerpt &&
    first?.inlines
      .map((i) => i.text)
      .join("")
      .trim() === post.excerpt.trim()
  );
}

// Bind local copy to reviewed CMS revisions. A newer sync takes precedence.
const revisions = new Map([
  [
    "40aebb8a-c86a-81ea-abaa-e15c0f604218",
    {
      version: "2026-11-17T05:36:00.000Z",
      title: "家人遇上愛情詐騙怎麼辦？從「殺豬盤」看懂信任陷阱",
      excerpt:
        "從每天的問候到邀約投資，騙子如何一步步取得信任？當家人準備匯款，先放下責備，陪他一起核對對方的身分與金流。",
    },
  ],
  [
    "41febb8a-c86a-819c-afc4-d98d065c9aba",
    {
      version: "2026-11-28T05:30:00.000Z",
      title: "熟人開口就能照辦嗎？職場社交工程的五個警訊",
      excerpt:
        "從 Megaspeed 晶片調查談人際信任與組織風險。遇到熟人引薦、要求保密或跳過流程，如何分開確認對方的身分與授權？",
    },
  ],
]);
export function isCallbackPost(id: string) {
  return revisions.has(id);
}
export function readerEdition(post: Post): Post {
  const edit = revisions.get(post.id);
  if (
    !edit ||
    post.source !== "notion" ||
    edit.version !== post.updatedAt ||
    detectInternalContamination(post).contaminated
  )
    return post;
  const first = post.blocks[0];
  const blocks =
    first?.type === "heading" && readerBlocks(post).anchor
      ? [
          { ...first, inlines: [{ text: edit.title }] }, // The duplicate H2 is omitted by readerBlocks. Its direct children now follow the page H1.
          ...post.blocks
            .slice(1)
            .map((block) => (block.type === "heading" ? { ...block, level: 2 as const } : block)),
        ]
      : post.blocks;
  return {
    ...post,
    blocks,
    title: edit.title,
    excerpt: edit.excerpt,
    updatedAt: "2026-12-15T11:00:00.000Z",
  };
}
