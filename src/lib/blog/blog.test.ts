/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { readShelf, updateEntry, progressAt } from "./shelf.ts";
import { readerEdition, editorial, companion, readerBlocks, repeatsIntro } from "./editorial.ts";

import { BlockError, convertBlocks, pageToPost } from "./notion.ts";
import type { NotionBlock, NotionPage, NotionRichText } from "./notion.ts";
import {
  adjacentPosts,
  estimateReadingMinutes,
  isPublic,
  pickFeature,
  plainText,
  tableOfContents,
  groupByMonth,
  toSummary,
  validatePost,
  weekDays,
  weekIndex,
} from "./posts.ts";
import { isoWeekKey, isoWeekday, taipeiDate, weekKeyToMonday, weekStart } from "./time.ts";
import type { Post } from "./types.ts";

const rt = (text: string, extra: Partial<NotionRichText> = {}): NotionRichText => ({
  type: "text",
  plain_text: text,
  href: null,
  ...extra,
});
const block = (id: string, type: string, data: object, children?: NotionBlock[]): NotionBlock => ({
  id,
  type,
  has_children: Boolean(children),
  ...(children ? { children } : {}),
  [type]: data,
});
const para = (id: string, text: string) => block(id, "paragraph", { rich_text: [rt(text)] });

const basePost: Post = {
  id: "p1",
  title: "測試",
  slug: "test-post",
  date: "2026-10-05",
  topic: "body",
  status: "Published",
  publishedAt: "2026-10-05T06:00:00+08:00",
  updatedAt: "2026-10-05T06:00:00+08:00",
  excerpt: "",
  blocks: [{ type: "paragraph", inlines: [{ text: "內容" }] }],
  source: "notion",
};
const NOW = new Date("2026-10-05T12:00:00+08:00");

test("台北日期：UTC 前一天深夜算台北的隔天", () => {
  assert.equal(taipeiDate("2026-10-04T16:30:00Z"), "2026-10-05");
  assert.equal(taipeiDate("2026-10-04T15:59:00Z"), "2026-10-04");
});

test("ISO 週：週一為起點，跨年用 ISO week-year", () => {
  assert.equal(isoWeekday("2026-10-05"), 1);
  assert.equal(isoWeekday("2026-10-11"), 7);
  assert.equal(weekStart("2026-10-11"), "2026-10-05");
  assert.equal(isoWeekKey("2026-10-05"), "2026-W41");
  // 2027-01-01 是週五，屬於 2026 年第 53 週
  assert.equal(isoWeekKey("2027-01-01"), "2026-W53");
  // 2024-12-30 是週一，屬於 2025 年第 1 週
  assert.equal(isoWeekKey("2024-12-30"), "2025-W01");
});

test("發布閘門：Draft、Review、排程未到、封存、校驗失敗都不公開", () => {
  assert.equal(isPublic(basePost, NOW), true);
  assert.equal(isPublic({ ...basePost, status: "Draft" }, NOW), false);
  assert.equal(isPublic({ ...basePost, status: "Review" }, NOW), false);
  assert.equal(isPublic({ ...basePost, publishedAt: "2026-10-05T12:00:01+08:00" }, NOW), false);
  assert.equal(isPublic({ ...basePost, archived: true }, NOW), false);
  assert.equal(isPublic({ ...basePost, slug: "Bad Slug" }, NOW), false);
  assert.equal(isPublic({ ...basePost, blocks: [] }, NOW), false);
});

test("校驗：slug 只允許小寫英數與連字號，空 slug 阻擋發布", () => {
  assert.deepEqual(validatePost(basePost), []);
  assert.equal(validatePost({ ...basePost, slug: "" }).length, 1);
  assert.equal(validatePost({ ...basePost, slug: "中文" }).length, 1);
  assert.equal(validatePost({ ...basePost, topic: "rest" as never }).length, 1);
});

test("精選：今天有稿才叫今日，否則是最新，不把舊文冒充今日", () => {
  const today = toSummary(basePost);
  const old = toSummary({ ...basePost, id: "p0", slug: "old", date: "2026-10-03" });
  assert.equal(pickFeature([today, old], NOW)?.kind, "today");
  assert.deepEqual(pickFeature([old], NOW), { kind: "latest", post: old });
  assert.equal(pickFeature([], NOW), null);
});

test("本週七天：缺稿日是空陣列，一天多篇全部列出", () => {
  const a = toSummary(basePost);
  const b = toSummary({ ...basePost, id: "p2", slug: "second" });
  const days = weekDays([a, b], NOW);
  assert.equal(days.length, 7);
  assert.equal(days[0].date, "2026-10-05");
  assert.equal(days[0].posts.length, 2);
  assert.equal(days[1].posts.length, 0);
  assert.equal(days[6].date, "2026-10-11");
});

test("前後篇：第一篇與最後一篇只有一側", () => {
  const list = ["c", "b", "a"].map((slug, i) =>
    toSummary({ ...basePost, id: slug, slug, publishedAt: `2026-10-0${5 - i}T06:00:00+08:00` }),
  );
  assert.equal(adjacentPosts(list, list[0].path).newer, undefined);
  assert.equal(adjacentPosts(list, list[0].path).older?.slug, "b");
  assert.equal(adjacentPosts(list, list[2].path).older, undefined);
  assert.equal(adjacentPosts(list, list[1].path).newer?.slug, "c");
});

test("閱讀時間：最少 1 分鐘；目錄超過三個 H2 才出現", () => {
  assert.equal(estimateReadingMinutes(basePost.blocks), 1);
  const long = [{ type: "paragraph" as const, inlines: [{ text: "字".repeat(1200) }] }];
  assert.equal(estimateReadingMinutes(long), 3);
  const h2 = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      type: "heading" as const,
      level: 2 as const,
      id: `h-${i}`,
      inlines: [{ text: `標題 ${i}` }],
    }));
  assert.equal(tableOfContents(h2(3)).length, 0);
  assert.equal(tableOfContents(h2(4)).length, 4);
});

test("Notion 轉換：連續清單項合併，三層巢狀保留順序與編號類型", () => {
  const li = (id: string, text: string, children?: NotionBlock[]) =>
    block(id, "numbered_list_item", { rich_text: [rt(text)] }, children);
  const bullet = (id: string, text: string, children?: NotionBlock[]) =>
    block(id, "bulleted_list_item", { rich_text: [rt(text)] }, children);
  const { blocks } = convertBlocks(
    [li("1", "一", [bullet("1a", "一之一", [bullet("1a1", "第三層")])]), li("2", "二")],
    new Map(),
  );
  assert.equal(blocks.length, 1);
  const list = blocks[0];
  assert.ok(list.type === "list" && list.ordered);
  assert.equal(list.items.length, 2);
  const nested = list.items[0].children?.[0];
  assert.ok(nested?.type === "list" && nested.ordered === false);
  const third = nested.items[0].children?.[0];
  assert.ok(third?.type === "list");
  assert.equal(third.items[0].inlines[0].text, "第三層");
});

test("Notion 轉換：清單項目底下可混用項目與編號清單", () => {
  const bullet = (id: string, text: string, children?: NotionBlock[]) =>
    block(id, "bulleted_list_item", { rich_text: [rt(text)] }, children);
  const num = (id: string, text: string, children?: NotionBlock[]) =>
    block(id, "numbered_list_item", { rich_text: [rt(text)] }, children);
  const { blocks } = convertBlocks(
    [
      bullet("b", "項目", [num("n1", "編號一"), num("n2", "編號二"), bullet("b1", "再回到項目")]),
      num("s", "步驟", [bullet("s1", "細節"), num("s2", "再編號")]),
    ],
    new Map(),
  );
  assert.equal(blocks.length, 2);
  const bullets = blocks[0];
  const steps = blocks[1];
  assert.ok(bullets.type === "list" && !bullets.ordered);
  assert.ok(steps.type === "list" && steps.ordered);
  assert.deepEqual(
    bullets.items[0].children?.map((child) => {
      assert.equal(child.type, "list");
      if (child.type !== "list") return null;
      return {
        ordered: child.ordered,
        text: child.items.map((item) => item.inlines[0].text),
      };
    }),
    [
      { ordered: true, text: ["編號一", "編號二"] },
      { ordered: false, text: ["再回到項目"] },
    ],
  );
  assert.deepEqual(
    steps.items[0].children?.map((child) => {
      assert.equal(child.type, "list");
      if (child.type !== "list") return null;
      return {
        ordered: child.ordered,
        text: child.items.map((item) => item.inlines[0].text),
      };
    }),
    [
      { ordered: false, text: ["細節"] },
      { ordered: true, text: ["再編號"] },
    ],
  );
  assert.match(plainText(blocks), /項目編號一編號二再回到項目/);
  assert.match(plainText(blocks), /步驟細節再編號/);

  for (const [parent, childId] of [
    [bullet("bad-b", "父", [block("embed-b", "embed", { url: "https://example.com" })]), "embed-b"],
    [num("bad-n", "父", [block("child-n", "child_page", { title: "子頁" })]), "child-n"],
  ] as const) {
    assert.throws(
      () => convertBlocks([parent], new Map()),
      (err: unknown) => err instanceof BlockError && err.blockId === childId,
      childId,
    );
  }
});

test("Notion 轉換：清單項目底下的段落、引文、程式碼依序保留", () => {
  const bullet = (id: string, text: string, children?: NotionBlock[]) =>
    block(id, "bulleted_list_item", { rich_text: [rt(text)] }, children);
  const num = (id: string, text: string, children?: NotionBlock[]) =>
    block(id, "numbered_list_item", { rich_text: [rt(text)] }, children);
  const quote = (id: string, text: string) => block(id, "quote", { rich_text: [rt(text)] });
  const code = (id: string, text: string, language?: string) =>
    block(id, "code", {
      rich_text: [rt(text)],
      ...(language ? { language } : {}),
      caption: language ? [rt("圖說")] : [],
    });
  const { blocks } = convertBlocks(
    [
      bullet("b", "項目", [
        block("pm", "paragraph", {
          rich_text: [
            rt("見 "),
            rt("專案頁", { type: "mention", href: "https://www.notion.so/x" }),
          ],
        }),
        quote("q", "慢慢來。\n——筆記"),
        bullet("b1", "子項目"),
        code("c", "echo hi", "bash"),
      ]),
      num("s", "步驟", [
        para("p2", "編號下的段落"),
        quote("q2", "一段引文"),
        code("c2", "const x = 1"),
      ]),
    ],
    new Map(),
  );
  const bullets = blocks[0];
  const steps = blocks[1];
  assert.ok(bullets.type === "list" && !bullets.ordered);
  assert.ok(steps.type === "list" && steps.ordered);
  assert.deepEqual(
    bullets.items[0].children?.map((child) => child.type),
    ["paragraph", "quote", "list", "code"],
  );
  assert.deepEqual(bullets.items[0].children?.[0], {
    type: "paragraph",
    inlines: [{ text: "見 " }, { text: "專案頁" }],
  });
  assert.deepEqual(bullets.items[0].children?.[1], {
    type: "quote",
    inlines: [{ text: "慢慢來。" }],
    source: "筆記",
  });
  assert.deepEqual(bullets.items[0].children?.[3], {
    type: "code",
    code: "echo hi",
    language: "bash",
    caption: "圖說",
  });
  assert.deepEqual(
    steps.items[0].children?.map((child) => child.type),
    ["paragraph", "quote", "code"],
  );
  assert.deepEqual(steps.items[0].children?.[2], { type: "code", code: "const x = 1" });
  assert.match(plainText(blocks), /項目見 專案頁慢慢來。子項目/);
  assert.doesNotMatch(plainText(blocks), /echo hi/);
  assert.match(plainText(blocks), /步驟編號下的段落一段引文/);

  // 今日同步被擋的 24 篇都是這三種子區塊：約 20 段、3 則引文、1 個程式碼。
  const bulk = bullet("bulk", "父", [
    ...Array.from({ length: 20 }, (_, i) => para(`p${i}`, `段落${i}`)),
    quote("bq1", "引文一"),
    quote("bq2", "引文二"),
    quote("bq3", "引文三"),
    code("bc", "print(1)", "python"),
  ]);
  const converted = convertBlocks([bulk], new Map());
  const children = converted.blocks[0];
  assert.ok(children.type === "list" && !children.ordered);
  assert.deepEqual(
    children.items[0].children?.map((child) => child.type),
    [...Array.from({ length: 20 }, () => "paragraph"), "quote", "quote", "quote", "code"],
  );
});

test("Notion 轉換：頁面與人員 mention 轉成純文字，不阻擋也不加連結", () => {
  const paragraph = block("m", "paragraph", {
    rich_text: [
      rt("見 "),
      rt("專案頁", { type: "mention", href: "https://www.notion.so/project-page" }),
      rt(" 與 "),
      rt("某人", { type: "mention", annotations: { bold: true } }),
      rt("，站外仍是連結", { href: "https://example.com/notes" }),
    ],
  });
  const { blocks } = convertBlocks([paragraph], new Map());
  assert.deepEqual(blocks, [
    {
      type: "paragraph",
      inlines: [
        { text: "見 " },
        { text: "專案頁" },
        { text: " 與 " },
        { text: "某人", bold: true },
        { text: "，站外仍是連結", href: "https://example.com/notes" },
      ],
    },
  ]);
});

test("Notion 轉換：引文拆出來源；經文保留原文並要求出處", () => {
  const quote = block("q", "quote", { rich_text: [rt("慢一點，才聽得見。\n——某次錄音後的筆記")] });
  const scripture = block("s", "callout", {
    icon: { emoji: "📖" },
    rich_text: [rt("你們要休息，要知道我是神。\n——詩篇 46:10（和合本）")],
  });
  const { blocks } = convertBlocks([quote, scripture], new Map());
  assert.deepEqual(blocks[0], {
    type: "quote",
    inlines: [{ text: "慢一點，才聽得見。" }],
    source: "某次錄音後的筆記",
  });
  assert.deepEqual(blocks[1], {
    type: "scripture",
    inlines: [{ text: "你們要休息，要知道我是神。" }],
    reference: "詩篇 46:10",
    version: "和合本",
  });
  const noSource = block("s2", "callout", { icon: { emoji: "📖" }, rich_text: [rt("沒有出處")] });
  assert.throws(() => convertBlocks([noSource], new Map()), BlockError);
});

test("Notion 轉換：不支援的區塊、內部連結、危險協定、未抓完的子區塊都阻擋並帶 block ID", () => {
  const cases: NotionBlock[] = [
    block("embed-1", "embed", { url: "https://example.com" }),
    block("child-1", "child_page", { title: "子頁" }),
    block("link-1", "paragraph", { rich_text: [rt("內部", { href: "/abc123" })] }),
    block("js-1", "paragraph", { rich_text: [rt("壞", { href: "javascript:alert(1)" })] }),
    block("eq-1", "paragraph", { rich_text: [rt("E=mc²", { type: "equation" })] }),
    { id: "partial-1", type: "toggle", has_children: true, toggle: { rich_text: [rt("展開")] } },
  ];
  for (const bad of cases) {
    assert.throws(
      () => convertBlocks([bad], new Map()),
      (err: unknown) => err instanceof BlockError && err.blockId === bad.id,
      bad.id,
    );
  }
});

test("Notion 轉換：heading_4 不再被阻擋，對應為 h3", () => {
  const h4 = block("dddddddd-4444", "heading_4", { rich_text: [rt("四級標")] });
  const { blocks, warnings } = convertBlocks([h4], new Map());
  assert.equal(warnings.length, 0);
  assert.equal(blocks[0].type === "heading" && blocks[0].level, 3);
});

test("Notion 轉換：H1 整體降級並留記錄；toggle 與分欄內容展開不丟失；圖片要有已擷取資產", () => {
  const h1 = block("aaaaaaaa-1111", "heading_1", { rich_text: [rt("大標")] });
  const h2 = block("bbbbbbbb-2222", "heading_2", { rich_text: [rt("中標")] });
  const toggle = block("t", "toggle", { rich_text: [rt("點開")] }, [para("t1", "藏在裡面的字")]);
  const columns = block("c", "column_list", {}, [
    block("c1", "column", {}, [para("c1p", "左欄")]),
    block("c2", "column", {}, [para("c2p", "右欄")]),
  ]);
  const { blocks, warnings } = convertBlocks([h1, h2, toggle, columns], new Map());
  assert.equal(warnings.length, 1);
  assert.deepEqual(
    blocks.map((b) => (b.type === "heading" ? `h${b.level}` : b.type)),
    ["h2", "h3", "paragraph", "paragraph", "paragraph", "paragraph"],
  );
  assert.equal(blocks[0].type === "heading" && blocks[0].id, "h-aaaaaaaa11");

  const image = block("img", "image", { caption: [rt("圖說")] });
  assert.throws(() => convertBlocks([image], new Map()), BlockError);
  const ok = convertBlocks(
    [image],
    new Map([["img", { src: "/blog/media/x.png", width: 8, height: 4 }]]),
  );
  assert.deepEqual(ok.blocks[0], {
    type: "image",
    src: "/blog/media/x.png",
    width: 8,
    height: 4,
    alt: "圖說",
    caption: "圖說",
  });
});

test("Notion 頁面：中文主題對應 slug；已發布文章的網址凍結；摘要缺值用首段", () => {
  const page: NotionPage = {
    id: "page-1",
    last_edited_time: "2026-10-06T01:00:00.000Z",
    properties: {
      Title: { title: [rt("睡眠與節奏")] },
      Slug: { rich_text: [rt("new-slug")] },
      Topic: { select: { name: "身體" } },
      Status: { status: { name: "Published" } },
      PublishedAt: { date: { start: "2026-10-04T23:30:00+08:00" } },
      Excerpt: { rich_text: [] },
      EpisodeURL: { url: null },
    },
  };
  const blocks = convertBlocks([para("p", "第一段文字。")], new Map()).blocks;
  const fresh = pageToPost(page, blocks);
  assert.equal(fresh.topic, "body");
  assert.equal(fresh.date, "2026-10-04");
  assert.equal(fresh.slug, "new-slug");
  assert.equal(fresh.excerpt, "第一段文字。");
  assert.equal(fresh.episode, undefined);

  const previous: Post = { ...fresh, slug: "old-slug", date: "2026-10-01" };
  const frozen = pageToPost(page, blocks, previous);
  assert.equal(frozen.slug, "old-slug");
  assert.equal(frozen.date, "2026-10-01");

  const trashed = pageToPost({ ...page, in_trash: true }, blocks);
  assert.equal(isPublic(trashed, new Date("2026-10-06T12:00:00+08:00")), false);
});

test("同步腳本：阻擋紀錄同時帶標題與頁面 ID", async () => {
  const { blockedPostLine } = await import("../../../scripts/sync-blog.ts");
  assert.equal(
    blockedPostLine("睡眠與節奏", "42993ef1-8665-4ee8-92bc-377269e90b7b", "主題不合法"),
    "「睡眠與節奏」（42993ef1-8665-4ee8-92bc-377269e90b7b）：主題不合法",
  );
  assert.equal(blockedPostLine("  ", "page-1", "原因"), "頁面 page-1：原因");
});

test("同步腳本：從檔頭讀出 PNG 與 GIF 尺寸，無法辨識的格式回傳 null", async () => {
  const { imageSize } = await import("../../../scripts/sync-blog.ts");
  const png = new Uint8Array(24);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  new DataView(png.buffer).setUint32(16, 720);
  new DataView(png.buffer).setUint32(20, 360);
  assert.deepEqual(imageSize(png), { width: 720, height: 360 });
  const gif = new Uint8Array(16);
  gif.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x40, 0x01, 0xf0, 0x00]);
  assert.deepEqual(imageSize(gif), { width: 320, height: 240 });
  assert.equal(imageSize(new Uint8Array(32)), null);
});

test("週碼換回週一：跨年正確，格式錯誤或不存在的週回傳 null", () => {
  assert.equal(weekKeyToMonday("2026-W41"), "2026-10-05");
  assert.equal(weekKeyToMonday("2025-W01"), "2024-12-30");
  assert.equal(weekKeyToMonday("2026-W53"), "2026-12-28");
  assert.equal(weekKeyToMonday("2026-W54"), null);
  assert.equal(weekKeyToMonday("2025-W53"), null);
  assert.equal(weekKeyToMonday("2026-W00"), null);
  assert.equal(weekKeyToMonday("2026-41"), null);
  assert.equal(weekKeyToMonday("archive"), null);
});

test("封存分組：依年月、維持新到舊；週索引：缺稿日為空、一天多篇依時間排列", () => {
  const mk = (slug: string, date: string, time = "06:00") =>
    toSummary({ ...basePost, id: slug, slug, date, publishedAt: `${date}T${time}:00+08:00` });
  const list = [
    mk("d", "2026-10-05", "20:00"),
    mk("c", "2026-10-05"),
    mk("b", "2026-09-30"),
    mk("a", "2026-09-01"),
  ];
  const groups = groupByMonth(list);
  assert.deepEqual(
    groups.map((g) => [g.month, g.posts.length]),
    [
      ["2026-10", 2],
      ["2026-09", 2],
    ],
  );
  const week = weekIndex(list, "2026-10-05");
  assert.equal(week.length, 7);
  assert.deepEqual(
    week[0].posts.map((p) => p.slug),
    ["c", "d"],
  );
  assert.equal(
    week.slice(1).every((day) => day.posts.length === 0),
    true,
  );
  // 上一週只會拿到 09-30 那一篇，不會混入別週
  assert.equal(weekIndex(list, "2026-09-28").flatMap((d) => d.posts).length, 1);
});

test("一般區塊的子區塊會依順序保留，包含巢狀內容", () => {
  const parent = block("parent", "paragraph", { rich_text: [rt("父段落")] }, [
    para("child", "子段落"),
    block("nested", "quote", { rich_text: [rt("引文")] }, [para("grandchild", "孫段落")]),
  ]);
  assert.deepEqual(
    plainText(convertBlocks([parent], new Map()).blocks),
    "父段落\n子段落\n引文\n孫段落",
  );
});

test("同步校驗失敗時保留已發布舊版並記錄阻擋原因", async () => {
  const { retainBlockedPost } = await import("../../../scripts/sync-blog.ts");
  const posts: Post[] = [];
  const paths = new Set<string>();
  const blocked: string[] = [];
  retainBlockedPost(basePost, "p1", "缺少標題", posts, paths, blocked, basePost);
  assert.deepEqual(posts, [basePost]);
  assert.ok(paths.has("2026-10-05-test-post"));
  assert.match(blocked[0], /缺少標題/);
});

test("待辦區塊保留勾選狀態和文字", () => {
  const blocks = [
    block("todo1", "to_do", { rich_text: [rt("待完成")], checked: false }),
    block("todo2", "to_do", { rich_text: [rt("已完成")], checked: true }),
  ];
  assert.equal(plainText(convertBlocks(blocks, new Map()).blocks), "☐ 待完成\n☑ 已完成");
});

test("清單項目中的分隔線保留順序", () => {
  const blocks = [
    block("item", "bulleted_list_item", { rich_text: [rt("項目")] }, [
      para("before", "之前"),
      block("divider", "divider", {}),
      para("after", "之後"),
    ]),
  ];
  const result = convertBlocks(blocks, new Map()).blocks;
  assert.equal(result[0].type, "list");
  if (result[0].type === "list")
    assert.deepEqual(
      result[0].items[0].children?.map((c) => c.type),
      ["paragraph", "divider", "paragraph"],
    );
});

test("同步轉換提醒編輯者檢查可能混入的製作素材", () => {
  const result = convertBlocks(
    [block("bundle", "code", { rich_text: [rt("# FINAL_CONTENT_BUNDLE.md\n## Action Plan")] })],
    new Map(),
  );
  assert.ok(result.warnings.some((warning) => warning.includes("bundle")));
  assert.equal(result.blocks[0].type, "code");
});

test("sitemap 群組更新時間取最近修訂，即使舊文章較晚修改", async () => {
  const { latestUpdatesBy } = await import("./sitemap.ts");
  const posts = [
    { topic: "work", updatedAt: "2026-10-01T00:00:00Z" },
    { topic: "work", updatedAt: "2026-11-01T00:00:00Z" },
    { topic: "body", updatedAt: "2026-09-01T00:00:00Z" },
  ];
  assert.deepEqual(
    latestUpdatesBy(posts, (post) => post.topic),
    [
      ["work", "2026-11-01T00:00:00Z"],
      ["body", "2026-09-01T00:00:00Z"],
    ],
  );
});

test("同步去重：忽略同步時間，但文章內容變動時不可視為相同", async () => {
  const { sameSnapshotPosts } = await import("../../../scripts/sync-dedup.ts");
  assert.equal(
    sameSnapshotPosts(
      { syncedAt: "old", posts: [basePost] },
      { syncedAt: "new", posts: [basePost] },
    ),
    true,
  );
  assert.equal(
    sameSnapshotPosts(
      { syncedAt: "old", posts: [basePost] },
      { syncedAt: "new", posts: [{ ...basePost, title: "更改" }] },
    ),
    false,
  );
});

test("損壞或截斷的圖片不會讓同步程序因尺寸解析崩潰", async () => {
  const { imageSize } = await import("../../../scripts/sync-blog.ts");
  for (const bytes of [
    new Uint8Array([0x89, 0x50]),
    new Uint8Array([0x47, 0x49]),
    new Uint8Array(16).map((_, i) =>
      i === 12 ? 86 : i === 13 ? 80 : i === 14 ? 56 : i === 15 ? 88 : 0,
    ),
  ]) {
    assert.equal(imageSize(bytes), null);
  }
});

test("圖片擷取回報 HTTP 狀態與區塊 ID，避免暴露來源網址", async () => {
  const { resolveImages } = await import("../../../scripts/sync-blog.ts");
  const image = block("image-id", "image", {
    type: "external",
    external: { url: "https://example.com/private" },
  });
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(null, { status: 403 });
    await assert.rejects(
      () => resolveImages([image]),
      (error: Error) =>
        error.message.includes("403") &&
        error.message.includes("image-id") &&
        !error.message.includes("example.com"),
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Notion 遇到限流會重試並遵守 Retry-After", async () => {
  const { fetchNotionJson } = await import("../../../scripts/notion-http.ts");
  let calls = 0;
  const delays: number[] = [];
  const fetcher: typeof fetch = async () =>
    ++calls === 1
      ? new Response(null, { status: 429, headers: { "Retry-After": "2" } })
      : Response.json({ ok: true });
  assert.deepEqual(
    await fetchNotionJson("/test", "token", undefined, {
      fetcher,
      wait: async (ms) => {
        delays.push(ms);
      },
    }),
    { ok: true },
  );
  assert.equal(calls, 2);
  assert.deepEqual(delays, [2000]);
});

test("Notion 非暫時性錯誤不重試，也不洩露權杖", async () => {
  const { fetchNotionJson } = await import("../../../scripts/notion-http.ts");
  let calls = 0;
  const fetcher: typeof fetch = async () => {
    calls++;
    return new Response(null, { status: 403 });
  };
  await assert.rejects(
    () => fetchNotionJson("/test", "secret-token", undefined, { fetcher }),
    (error: Error) => error.message.includes("403") && !error.message.includes("secret-token"),
  );
  assert.equal(calls, 1);
});

test("Notion 請求逾時後會結束並維持錯誤狀態", async () => {
  const { fetchNotionJson } = await import("../../../scripts/notion-http.ts");
  const fetcher: typeof fetch = async (_url, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
    });
  await assert.rejects(
    () => fetchNotionJson("/test", "token", undefined, { fetcher, timeoutMs: 10, attempts: 1 }),
    /逾時/,
  );
});

test("同步預留仍在 Notion 的既有文章網址，避免新文章搶先占用", async () => {
  const { reservePublishedPaths, hasPathConflict } = await import("../../../scripts/sync-blog.ts");
  const reserved = reservePublishedPaths([basePost], [basePost.id]);
  assert.equal(hasPathConflict("2026-10-05-test-post", "new-post", reserved, new Set()), true);
  assert.equal(hasPathConflict("2026-10-05-test-post", basePost.id, reserved, new Set()), false);
  assert.equal(reservePublishedPaths([basePost], []).size, 0);
});

test("既有快照若有兩篇共用網址，整批中止以免產生不一致資料", async () => {
  const { reservePublishedPaths } = await import("../../../scripts/sync-blog.ts");
  assert.throws(
    () => reservePublishedPaths([basePost, { ...basePost, id: "other" }], [basePost.id, "other"]),
    /網址重複/,
  );
});

test("封存搜尋同時比對標題與摘要，忽略大小寫與前後空白", async () => {
  const { matchesArchiveSearch } = await import("./archive-search.ts");
  const post = { title: "AI 與生活", excerpt: "如何照顧家庭" };
  assert.equal(matchesArchiveSearch(post, " ai "), true);
  assert.equal(matchesArchiveSearch(post, "家庭"), true);
  assert.equal(matchesArchiveSearch(post, "健康"), false);
  assert.equal(matchesArchiveSearch(post, "  "), true);
});

test("封存分頁保留年月分組與順序，超出頁數時回到最後一頁", async () => {
  const { paginateArchive } = await import("./archive-search.ts");
  const groups = [
    { month: "2026-10", posts: [1, 2, 3] },
    { month: "2026-09", posts: [4, 5] },
  ];
  assert.deepEqual(paginateArchive(groups, 2, 2), {
    groups: [
      { month: "2026-10", posts: [3] },
      { month: "2026-09", posts: [4] },
    ],
    page: 2,
    totalPages: 3,
    total: 5,
  });
  assert.deepEqual(paginateArchive(groups, 99, 2), {
    groups: [{ month: "2026-09", posts: [5] }],
    page: 3,
    totalPages: 3,
    total: 5,
  });
  assert.deepEqual(paginateArchive([], 5, 2), { groups: [], page: 1, totalPages: 1, total: 0 });
});

test("內容審核提示未解析引用與明確內部註記，並保留正文", () => {
  const result = convertBlocks(
    [
      para("citation", "研究指出趨勢上升 [web:3]，另見 [file:2]。"),
      para("internal", "【內部註記】發布前確認來源"),
      para("public", "正常文章"),
    ],
    new Map(),
  );
  assert.ok(result.warnings.some((w) => w.includes("citation") && w.includes("引用")));
  assert.ok(result.warnings.some((w) => w.includes("internal") && w.includes("內部")));
  assert.equal(result.blocks.length, 3);
  assert.ok(plainText(result.blocks).includes("[web:3]"));
});

test("封存年月篩選只接受有效年月", async () => {
  const { validArchiveMonth } = await import("./archive-search.ts");
  assert.equal(validArchiveMonth("2026-10"), "2026-10");
  assert.equal(validArchiveMonth("2026-13"), undefined);
  assert.equal(validArchiveMonth("2026-00"), undefined);
  assert.equal(validArchiveMonth("2026-1"), undefined);
});

test("延伸閱讀僅選同主題文章，排除自己並維持時間順序", async () => {
  const { relatedPosts } = await import("./posts.ts");
  const current = toSummary(basePost);
  const same = { ...current, id: "same", path: "same" };
  const other = { ...current, id: "other", path: "other", topic: "mood" as const };
  assert.deepEqual(relatedPosts([current, other, same], current), [same]);
});

test("公開正文標記僅公開指定摺疊區塊內的內容，未標記文章維持原狀", async () => {
  const { selectPublicBlocks } = await import("./notion.ts");
  const ordinary = [para("normal", "一般文章")];
  assert.deepEqual(selectPublicBlocks(ordinary), ordinary);
  const publicBlock = block("scope", "toggle", { rich_text: [rt("【公開正文】")] }, [
    para("inside", "公開內容"),
  ]);
  const selected = selectPublicBlocks([
    para("private", "內部資料"),
    publicBlock,
    para("after", "製作備註"),
  ]);
  assert.deepEqual(
    selected.map((item) => item.id),
    ["inside"],
  );
});

test("公開正文標記重複或缺少內容時阻擋發布", async () => {
  const { selectPublicBlocks } = await import("./notion.ts");
  const marker = (id: string, children?: NotionBlock[]) =>
    block(id, "toggle", { rich_text: [rt("【公開正文】")] }, children);
  assert.throws(
    () =>
      selectPublicBlocks([marker("one", [para("p", "文字")]), marker("two", [para("q", "文字")])]),
    /重複/,
  );
  assert.throws(() => selectPublicBlocks([marker("empty")]), /空/);
});

test("公開正文標記若誤用為普通段落，應阻擋而不是公開整頁", async () => {
  const { selectPublicBlocks } = await import("./notion.ts");
  assert.throws(
    () => selectPublicBlocks([para("marker", "【公開正文】"), para("private", "內部")]),
    /摺疊/,
  );
});

test("公開正文標記放在巢狀區塊時阻擋同步，避免誤公開其他內容", async () => {
  const { selectPublicBlocks } = await import("./notion.ts");
  const nested = block("parent", "toggle", { rich_text: [rt("筆記")] }, [
    block("marker", "toggle", { rich_text: [rt("【公開正文】")] }, [para("public", "公開")]),
  ]);
  assert.throws(() => selectPublicBlocks([nested, para("private", "內部")]), /最外層/);
});

test("公開正文範圍外的圖片不會被下載", async () => {
  const { selectPublicBlocks } = await import("./notion.ts");
  const { resolveImages } = await import("../../../scripts/sync-blog.ts");
  const privateImage = block("private-image", "image", {
    type: "external",
    external: { url: "https://example.com/private" },
  });
  const marker = block("scope", "toggle", { rich_text: [rt("【公開正文】")] }, [
    para("public", "公開內容"),
  ]);
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => {
      calls++;
      throw new Error("unexpected download");
    };
    assert.equal((await resolveImages(selectPublicBlocks([privateImage, marker]))).size, 0);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("圖片下載逾時回報區塊 ID 並保護來源網址", async () => {
  const { downloadImage } = await import("../../../scripts/sync-blog.ts");
  const fetcher: typeof fetch = async (_url, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new Error("sensitive URL")), {
        once: true,
      });
    });
  await assert.rejects(
    () =>
      downloadImage("https://example.com/private?secret=1", "block-image", {
        timeoutMs: 10,
        fetcher,
      }),
    (error: Error) =>
      error.message.includes("逾時") &&
      error.message.includes("block-image") &&
      !error.message.includes("secret"),
  );
});

test("圖片回應標頭後讀取內容停滯也會逾時", async () => {
  const { downloadImage } = await import("../../../scripts/sync-blog.ts");
  const fetcher: typeof fetch = async (_url, init) =>
    ({
      ok: true,
      headers: new Headers({ "Content-Type": "image/png" }),
      arrayBuffer: () =>
        new Promise((_resolve, reject) =>
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), {
            once: true,
          }),
        ),
    }) as Response;
  await assert.rejects(
    () => downloadImage("https://example.com/p.png", "body-block", { timeoutMs: 10, fetcher }),
    /逾時.*body-block/,
  );
});

test("Notion 分頁依序取得所有資料", async () => {
  const { collectNotionPages } = await import("../../../scripts/sync-blog.ts");
  const result = await collectNotionPages(async (cursor) =>
    cursor === null
      ? { results: [1], has_more: true, next_cursor: "next" }
      : { results: [2], has_more: false, next_cursor: null },
  );
  assert.deepEqual(result, [1, 2]);
});

test("Notion 分頁缺少游標或游標重複時中止，避免使用不完整資料", async () => {
  const { collectNotionPages } = await import("../../../scripts/sync-blog.ts");
  await assert.rejects(
    () => collectNotionPages(async () => ({ results: [1], has_more: true, next_cursor: null })),
    /游標/,
  );
  await assert.rejects(
    () => collectNotionPages(async () => ({ results: [1], has_more: true, next_cursor: "repeat" })),
    /游標/,
  );
  await assert.rejects(
    () =>
      collectNotionPages(
        async () => ({ results: null, has_more: false, next_cursor: null }) as never,
      ),
    /分頁/,
  );
});

test("Notion 轉換：區塊及行內公式保留原始表示式，不執行 HTML", () => {
  const expression = String.raw`\frac{a}{b} < c`;
  const formula = block("eq-block", "equation", { expression });
  const paragraph = block("eq-inline", "paragraph", {
    rich_text: [rt("公式："), rt("display", { type: "equation", equation: { expression } })],
  });
  const result = convertBlocks([formula, paragraph], new Map());
  assert.deepEqual(result.blocks, [
    { type: "paragraph", inlines: [{ text: expression, code: true }] },
    { type: "paragraph", inlines: [{ text: "公式：" }, { text: expression, code: true }] },
  ]);
  assert.ok(result.warnings.some((warning) => warning.includes("eq-block")));
});

test("Notion 轉換：無效公式仍阻擋文章並帶區塊 ID", () => {
  for (const bad of [
    block("eq-empty", "equation", { expression: " " }),
    block("eq-invalid", "equation", { expression: 123 }),
    block("inline-empty", "paragraph", {
      rich_text: [rt("", { type: "equation", equation: { expression: "" } })],
    }),
  ]) {
    assert.throws(
      () => convertBlocks([bad], new Map()),
      (err: unknown) => err instanceof BlockError && err.blockId === bad.id,
    );
  }
});

test("Notion 轉換：清單內標題及公式保留原始順序、巢狀內容與粗體", () => {
  const list = block("list", "bulleted_list_item", { rich_text: [rt("項目")] }, [
    para("before", "之前"),
    block("nested-title", "heading_3", { rich_text: [rt("子標題")] }, [
      para("under", "子標題內容"),
    ]),
    block("nested-equation", "equation", { expression: "a+b=c" }),
    para("after", "之後"),
  ]);
  const { blocks } = convertBlocks([list], new Map());
  assert.equal(blocks[0].type, "list");
  if (blocks[0].type === "list") {
    assert.deepEqual(blocks[0].items[0].children, [
      { type: "paragraph", inlines: [{ text: "之前" }] },
      { type: "paragraph", inlines: [{ text: "子標題", bold: true }] },
      { type: "paragraph", inlines: [{ text: "子標題內容" }] },
      { type: "paragraph", inlines: [{ text: "a+b=c", code: true }] },
      { type: "paragraph", inlines: [{ text: "之後" }] },
    ]);
  }
});

test("Notion 轉換：清單內未知區塊與缺失圖片仍阻擋文章", () => {
  const list = block("list", "numbered_list_item", { rich_text: [rt("項目")] }, [
    block("unsafe-embed", "embed", { url: "https://example.com" }),
  ]);
  assert.throws(
    () => convertBlocks([list], new Map()),
    (err: unknown) => err instanceof BlockError && err.blockId === "unsafe-embed",
  );
  const image = block("missing-image", "image", { caption: [] });
  assert.throws(
    () => convertBlocks([image], new Map()),
    (err: unknown) => err instanceof BlockError && err.blockId === "missing-image",
  );
});

test("同主題選讀只採用通過發布限制的 Notion 文章，失效不回傳", () => {
  const choice = { ...basePost, id: editorial.body.postId };
  const now = new Date("2026-12-14T00:00:00Z");
  assert.equal(companion([choice], "body", now)?.id, choice.id);
  assert.equal(companion([choice], "family", now), undefined);
  for (const change of [
    { archived: true },
    { status: "Draft" as const },
    { source: "fixture" as const },
    { publishedAt: "2030-12-14T00:00:00Z" },
    { topic: "mood" as const },
    { blocks: [] },
  ]) {
    assert.equal(companion([{ ...choice, ...change }], "body", now), undefined);
  }
});
test("只略過與文章標題相同且不含連結的首行標題，保留原本錨點", () => {
  const heading = {
    type: "heading" as const,
    id: "first",
    level: 2 as const,
    inlines: [{ text: basePost.title }],
  };
  const p = { ...basePost, blocks: [heading, ...basePost.blocks] };
  assert.deepEqual(readerBlocks(p), { anchor: "first", blocks: basePost.blocks });
  assert.equal(p.blocks.length, 2);
  assert.equal(readerBlocks({ ...p, title: "別的標題" }).blocks.length, 2);
  assert.equal(
    readerBlocks({
      ...p,
      blocks: [
        { ...heading, inlines: [{ text: p.title, href: "https://example.org" }] },
        ...basePost.blocks,
      ],
    }).blocks.length,
    2,
  );
  assert.equal(readerBlocks({ ...p, blocks: [heading] }).blocks.length, 1);
});

test("摘要與第一段文字相同才略過，允許圖片與分段標記", () => {
  const p: Post = {
    ...basePost,
    excerpt: "一盞燈",
    blocks: [
      { type: "image", src: "/cover.jpg", width: 12, height: 12, alt: "燈" },
      { type: "paragraph", inlines: [{ text: "一盞" }, { text: "燈 " }] },
    ],
  };
  assert.ok(repeatsIntro(p));
  assert.ok(!repeatsIntro({ ...p, excerpt: "一盞" }));
  assert.ok(!repeatsIntro({ ...p, blocks: [] }));
  assert.equal(p.excerpt, "一盞燈");
});

test("閱讀清單只取有效的記錄，不信任儲存的標題或連結", () => {
  assert.deepEqual(readShelf("oops"), []);
  assert.deepEqual(
    readShelf(
      '[null, {}, {"id":"a","progress":3},{"id":"b","progress":0.4,"saved":true,"url":"x"}]',
    ),
    [{ id: "b", progress: 0.4, saved: true }],
  );
});
test("重開頁首不覆寫進度，讀完後保留收藏，取消收藏不丟失續讀", () => {
  const saved = updateEntry([], "a", { saved: true });
  const halfway = updateEntry(saved, "a", { progress: 0.45 });
  assert.deepEqual(updateEntry(halfway, "a", { progress: 0 }), halfway);
  assert.deepEqual(updateEntry(halfway, "a", { saved: false }), [
    { id: "a", progress: 0.45, saved: false },
  ]);
  const done = updateEntry(halfway, "a", { progress: 1 });
  assert.deepEqual(done, [{ id: "a", progress: 1, saved: true }]);
  assert.deepEqual(updateEntry(done, "a", { saved: false }), []);
  assert.deepEqual(updateEntry(halfway, "a", { remove: true }), []);
});
test("閱讀百分比按正文與可視區計算，忽略短文和頁首", () => {
  assert.equal(progressAt(300, 3200, 800), 0);
  assert.equal(progressAt(-1200, 3200, 800), 0.5);
  assert.equal(progressAt(-2500, 3200, 800), 1);
  assert.equal(progressAt(-300, 1100, 800), 0);
});

test("回撥選讀只改核對過的版本，保留標題錨點並讓新版優先", () => {
  const original: Post = {
    ...basePost,
    id: "40aebb8a-c86a-81ea-abaa-e15c0f604218",
    updatedAt: "2026-11-17T05:36:00.000Z",
    blocks: [
      { type: "heading", level: 2, id: "old", inlines: [{ text: basePost.title }] },
      ...basePost.blocks,
    ],
  };
  const revised = readerEdition(original);
  assert.match(revised.title, /愛情詐騙/);
  assert.equal(revised.slug, original.slug);
  assert.equal(original.title, basePost.title);
  assert.deepEqual(readerBlocks(revised), { anchor: "old", blocks: basePost.blocks });
  const subheading = {
    type: "heading",
    level: 3,
    id: "section",
    inlines: [{ text: "練習" }],
  } as const;
  const nested = readerEdition({
    ...original,
    blocks: [...original.blocks, { ...subheading, inlines: [...subheading.inlines] }],
  });
  assert.deepEqual(readerBlocks(nested).blocks.at(-1), { ...subheading, level: 2 });
  const newer = { ...original, updatedAt: "2026-12-16T00:00:00Z" };
  assert.equal(readerEdition(newer), newer);
  assert.equal(readerEdition(basePost), basePost);
});
