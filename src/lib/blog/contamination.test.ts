import { readingCopy } from "./reading-copy.server.ts";
import { plainText, toSummary } from "./posts.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { reportContamination } from "../../../scripts/sync-blog.ts";
import { DRAFT_SLUG_REASON, detectInternalContamination } from "./contamination.ts";
import { isPublic, postPath } from "./posts.ts";
import type { BlogSnapshot } from "./types.ts";

const snapshot = JSON.parse(
  readFileSync(new URL("../../content/blog/snapshot.json", import.meta.url), "utf8"),
) as BlogSnapshot;
const cleanPaths = [
  "2026-11-14-draft-1151114-418ebb8ac86a803c9c42c22c691409ae",
  "2026-11-16-draft-1151116-419ebb8ac86a80db9a79c813c1b1f9a2",
  "2026-11-17-draft-1151117-41aebb8ac86a805592f7d5a6230a364e",
  "2026-11-18-peter-tsukahira-calling-41cebb8a",
  "2026-11-19-hear-conversational-receptiveness-41debb8a",
  "2026-11-20-automatic-millionaire-habits-41eebb8a",
  "2026-11-21-social-engineering-awareness-41febb8a",
  "2026-11-23-human-memory-ranganath-421ebb8a",
  "2026-11-24-lasting-change-purpose-422ebb8a",
  "2026-11-25-science-faith-and-health-423ebb8a",
  "2026-11-26-relationship-self-worth-424ebb8a",
  "2026-11-27-automatic-financial-habits-425ebb8a",
];
const contaminatedPaths = [
  "2026-01-05-post-20260105-5cbebb8ac8",
  "2026-10-09-draft-1151009-3f4ebb8ac86a8027826ffd6fd4203a46",
];

test("實際快照的兩篇正例、十二篇乾淨文與全量統計", (context) => {
  assert.ok(snapshot.syncedAt);
  const posts = snapshot.posts.filter((post) => isPublic(post, new Date(snapshot.syncedAt!)));
  const results = new Map(posts.map((post) => [postPath(post), detectInternalContamination(post)]));
  const count = [...results.values()].filter((result) => result.contaminated).length;
  const cleanHits = cleanPaths.filter((path) => results.get(path)?.contaminated);
  context.diagnostic(
    `公開快照：${count}/${posts.length} 篇命中；乾淨文：${cleanHits.length}/12 篇命中`,
  );
  for (const path of cleanPaths) assert.equal(results.get(path)?.contaminated, false, path);
  for (const path of contaminatedPaths) assert.equal(results.get(path)?.contaminated, true, path);
  for (const path of cleanPaths.slice(0, 3)) {
    assert.deepEqual(results.get(path)?.reasons, [DRAFT_SLUG_REASON], path);
  }
});

test("逐條強特徵可獨立命中，弱特徵與跨段的縮圖、Variant 不觸發", () => {
  const sample = { title: "文章", excerpt: "", slug: "draft-sample" };
  const paragraph = (...texts: string[]) => ({
    type: "paragraph" as const,
    inlines: texts.map((text) => ({ text })),
  });
  for (const marker of [
    "FINAL_CONTENT_BUNDLE",
    "[web:12]",
    "[file:3]",
    "【草稿待查核】",
    "編輯與搬運紀錄（非正文）",
    "【待大E補資料】",
    "【內部註記】",
    "VIDEO_SCRIPTS.md",
    "THREADS_SERIES.md",
    "Thumbnail Variant A",
    "縮圖：Variant C",
    "發布計畫：",
    "Image Prompt (Midjourney)",
  ]) {
    const block = paragraph(marker.slice(0, 3), marker.slice(3));
    assert.equal(
      detectInternalContamination({ ...sample, blocks: [block] }).contaminated,
      true,
      marker,
    );
  }
  const weak = [
    paragraph("縮圖與日常的 prompt"),
    paragraph("Variant A #hashtag"),
    paragraph("今天討論發布計畫。"),
  ];
  assert.deepEqual(detectInternalContamination({ ...sample, blocks: weak }), {
    contaminated: false,
    reasons: [DRAFT_SLUG_REASON],
  });
});

test("同步報告逐篇列出 slug 與原因，只有強特徵進入 PR 的提醒段落", () => {
  const sample = snapshot.posts.filter((post) =>
    [cleanPaths[0], contaminatedPaths[0]].includes(postPath(post)),
  );
  assert.equal(sample.length, 2);
  const lines: string[] = [];
  reportContamination(sample, (line) => lines.push(line));
  assert.match(lines[0], /1\/2 篇命中/);
  assert.equal(lines.filter((line) => line.startsWith("提醒")).length, 1);
  assert.ok(lines[1].includes(contaminatedPaths[0]));
  const reports = lines
    .filter((line) => line.startsWith("污染報告 "))
    .map((line) => JSON.parse(line.slice("污染報告 ".length)));
  assert.equal(reports.length, 2);
  assert.deepEqual(reports.find((report) => !report.contaminated)?.reasons, [DRAFT_SLUG_REASON]);
  assert.deepEqual(
    reports.map((report) => report.slug),
    sample.map((post) => post.slug),
  );
});

test("已核對的區塊範圍僅用於閱讀，保留原稿與索引判斷", () => {
  let applied = 0;
  for (const post of snapshot.posts) {
    const original = JSON.stringify(post);
    const copy = readingCopy(post);
    if (copy.post === post) continue;
    applied++;
    const path = postPath(post);
    assert.ok(detectInternalContamination(post).contaminated, path);
    assert.equal(detectInternalContamination(copy.post).contaminated, false, path);
    assert.equal(JSON.stringify(post), original);
    assert.ok(plainText(copy.post.blocks).length > 400, path);
    assert.doesNotMatch(
      JSON.stringify(copy.post.blocks),
      /步驟1：改寫文章|BMAD|ppl-ai-file|貼文包|已依.{0,12}流程/,
    );
    assert.equal(copy.post.blocks[0], post.blocks[0]);
    assert.equal(copy.post.slug, post.slug);
    assert.ok(toSummary(copy.post).readingMinutes < toSummary(post).readingMinutes);
    if (path === contaminatedPaths[1]) assert.match(copy.notice ?? "", /待查證/);
  }
  assert.ok(applied > 0);
});

test("同網址換稿、同稿換網址與測試稿均不套用舊範圍", () => {
  const post = snapshot.posts.find((p) => postPath(p) === contaminatedPaths[0])!;
  assert.notEqual(readingCopy(post).post, post);
  for (const changed of [
    { ...post, blocks: [...post.blocks].reverse() },
    { ...post, slug: "another-article" },
    { ...post, source: "fixture" as const },
  ])
    assert.equal(readingCopy(changed).post, changed);
});
