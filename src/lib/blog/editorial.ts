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
