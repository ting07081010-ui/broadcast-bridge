import type { Block, Inline, Post } from "./types.ts";

const TEXT_RULES: [string, RegExp][] = [
  ["FINAL_CONTENT_BUNDLE", /\bFINAL_CONTENT_BUNDLE\b/i],
  ["未解析的 web／file 引用", /\[(?:web|file):\d+\]/i],
  ["草稿待查核", /【草稿待查核】/],
  ["編輯與搬運紀錄（非正文）", /編輯與搬運紀錄\s*[（(]非正文[）)]/],
  ["待大E補", /【待大\s*E\s*補/i],
  ["內部註記", /【內部註記】/],
  ["內部製作檔名", /\b(?:VIDEO_?SCRIPTS|THREADS_?SERIES|BLOG_MASTER|IG_CAROUSEL_PLAN)\.md\b/i],
  ["Image Prompt", /\b(?:(?:image|midjourney)[\s-]+prompts?|prompts?\s*\(\s*midjourney)\b/i],
];
const PLAN_HEADING = /^(?:#{1,6}\s+)?(?:\d+[.)、]\s*)?發布計畫\s*[：:]?$/;
const THUMBNAIL = /縮圖|\bthumbnail\b/i;
const VARIANT = /\bvariant\s+[abc]\b/i;
export const DRAFT_SLUG_REASON = "draft- slug（輔助訊號）";

function inlineText(inlines: Inline[]): string {
  return inlines.map(({ text }) => text).join("");
}

/** 保留段落邊界，避免把兩個無關區塊拼成一筆縮圖製作訊號。 */
function* blockTexts(block: Block): Generator<string> {
  switch (block.type) {
    case "list":
      for (const item of block.items) {
        yield inlineText(item.inlines);
        for (const child of item.children ?? []) yield* blockTexts(child);
      }
      break;
    case "table":
      yield block.caption ?? "";
      for (const row of block.rows) yield row.map(inlineText).join(" ");
      break;
    case "code":
      yield block.caption ?? "";
      yield* block.code.split(/\r?\n\s*\r?\n/);
      break;
    case "image":
      yield block.alt;
      yield block.caption ?? "";
      break;
    case "divider":
      break;
    default:
      yield inlineText(block.inlines);
  }
}

export function detectInternalContamination(
  post: Pick<Post, "title" | "excerpt" | "slug" | "blocks">,
): { contaminated: boolean; reasons: string[] } {
  const passages = post.blocks.flatMap((block) => [...blockTexts(block)]);
  const texts = [post.title, post.excerpt, ...passages];
  const reasons = TEXT_RULES.filter(([, rule]) => texts.some((text) => rule.test(text))).map(
    ([reason]) => reason,
  );
  if (texts.some((text) => THUMBNAIL.test(text) && VARIANT.test(text))) {
    reasons.push("同段包含縮圖與 Variant A／B／C");
  }
  if (passages.some((text) => text.split(/\r?\n/).some((line) => PLAN_HEADING.test(line.trim())))) {
    reasons.push("發布計畫區塊");
  }
  const contaminated = reasons.length > 0;
  if (post.slug.startsWith("draft-")) reasons.push(DRAFT_SLUG_REASON);
  return { contaminated, reasons };
}
