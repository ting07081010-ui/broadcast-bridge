import peaks from "./peaks.json" with { type: "json" };
import {
  picks,
  choosePicks,
  coverTopic,
  waveformFor,
  chapters,
  guideFor,
  chapterAt,
  splitTitle,
} from "./editions.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { cachedFeed, fetchFeed, episodeExcerpt } from "./feed.ts";

test("外部來源逾時時中斷請求", async () => {
  const stalledFetch: typeof fetch = async (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
    });
  await assert.rejects(fetchFeed("https://example.com", 20, stalledFetch));
});

test("五分鐘內重用資料，解析失敗不能覆蓋前次結果，滿一天停止回傳", async () => {
  let time = 0,
    calls = 0;
  const read = cachedFeed(
    async () => (++calls === 1 ? ["ep1"] : []),
    () => time,
  );
  assert.deepEqual(await read(), { items: ["ep1"], stale: false });
  time = 299999;
  await read();
  assert.equal(calls, 1);
  time = 300000;
  assert.deepEqual(await read(), { items: ["ep1"], stale: true });
  time = 86400000;
  await assert.rejects(read());
});
test("第一次失敗不快取空結果，恢復後立即提供新內容", async () => {
  let calls = 0;
  const read = cachedFeed(async () => {
    if (++calls === 1) throw new Error("timeout");
    return [calls];
  });
  await assert.rejects(read());
  assert.deepEqual(await read(), { items: [2], stale: false });
});

import { matches, parseShelf, resumePosition, tagsFor } from "./listening.ts";
const sample = {
  id: "one",
  title: "AI 家庭",
  episodeNumber: 3,
  season: 4,
  pubDate: "",
  keywords: "教養",
  description: "科技與孩子",
  link: "",
};
test("跨季搜尋、全形字母與複合字詞", () => {
  assert.ok(matches(sample, "s4 EP003 ＡＩ 教養 孩子"));
  assert.ok(!matches(sample, "S3 EP003"));
});
test("主題交集可同時導向家庭與社會，未分類不虛構標籤", () => {
  assert.deepEqual(tagsFor(sample.title), ["family", "society"]);
  assert.deepEqual(tagsFor("隨筆"), []);
});
test("進度只採用有效秒數，播畢後不跳到片尾", () => {
  assert.equal(resumePosition(35, 90), 35);
  for (const n of [0, -1, NaN, Infinity, "3", 89, 92]) assert.equal(resumePosition(n, 90), 0);
});
test("同集號依 GUID 分離，損毀的本機資料可復原", () => {
  assert.deepEqual(parseShelf("broken"), {});
  const shelf = parseShelf(
    '{"one":{"seconds":24,"favorite":true},"two":{"seconds":38,"later":true}}',
  );
  assert.equal(shelf.one.seconds, 24);
  assert.equal(shelf.two.seconds, 38);
  assert.equal(shelf.two.favorite, false);
  assert.ok(shelf.two.later);
});

test("單集介紹保留原分段，省略重複頁尾", () => {
  assert.equal(
    episodeExcerpt("早安   大家<br />第二段 &amp; 筆記 \r\n  \n#podcast #家庭\nFB: ..."),
    "早安 大家\n第二段 & 筆記",
  );
  assert.equal(
    episodeExcerpt("<p>你好</p><p>分享</p>\n--\nHosting provided by <a>SoundOn</a>"),
    "你好\n分享",
  );
  assert.equal(episodeExcerpt("聲".repeat(849) + "🎧！"), "聲".repeat(849) + "🎧…");
});

test("選播依 GUID 綁定，同號或下架不會錯配，最新集不重複", () => {
  const a = { ...sample, id: picks[0].id },
    b = { ...sample, id: picks[1].id };
  assert.deepEqual(
    choosePicks([a, b, sample]).map((x) => x.topic),
    [picks[1].topic],
  );
  assert.deepEqual(
    choosePicks([sample, b, a]).map((x) => x.episode.id),
    [a.id, b.id],
  );
  assert.deepEqual(choosePicks([]), []);
  assert.equal(new Set(picks.map((x) => x.topic)).size, 6);
});
test("封面優先採用選播或系列主題，未分類使用通用圖", () => {
  assert.equal(coverTopic({ ...sample, title: "社會關懷說書會：心理健康" }), "society");
  assert.equal(coverTopic({ ...sample, title: "家庭和樂系列談焦慮" }), "family");
  assert.equal(coverTopic({ ...sample, title: "隨筆", keywords: "" }), undefined);
});
test("波形比對 GUID 和長度，避免改版音訊套到舊資料", () => {
  for (const pick of picks) {
    const bars = waveformFor({
      ...sample,
      id: pick.id,
      durationSec: peaks[pick.id as keyof typeof peaks].seconds + 1,
    });
    assert.equal(bars?.length, 108);
    assert.ok(bars?.every((v) => Number.isInteger(v) && v >= 0 && v <= 100));
    assert.equal(waveformFor({ ...sample, id: pick.id, durationSec: 5 }), undefined);
  }
  assert.equal(waveformFor(sample), undefined);
});

test("每集導聽從零開始，時間遞增且在音檔範圍內", () => {
  for (const [id, items] of Object.entries(chapters)) {
    const seconds = peaks[id as keyof typeof peaks].seconds;
    assert.equal(items[0][0], 0);
    assert.ok(
      items.every(([n, label], i) => label && n < seconds && (i === 0 || items[i - 1][0] < n)),
    );
    const e = { ...sample, id, durationSec: seconds, audioUrl: "https://example.org/test.mp3" };
    assert.equal(guideFor(e), items);
    assert.equal(guideFor({ ...e, durationSec: seconds + 10 }), undefined);
    assert.equal(guideFor({ ...e, audioUrl: undefined }), undefined);
  }
});
test("系列名分行顯示，保留其餘標題中的分隔符號", () => {
  assert.deepEqual(splitTitle("家庭說書會 - 一起聊聊：晚餐"), {
    series: "家庭說書會",
    title: "一起聊聊：晚餐",
  });
  assert.deepEqual(splitTitle("人生：下一步"), { series: "", title: "人生：下一步" });
});

test("首頁短等待失敗仍可用較長時間重試，成功後共用快取", async () => {
  const attempts: number[] = [];
  const load = cachedFeed(async (timeout = 5000) => {
    attempts.push(timeout);
    if (timeout < 5000) throw Error("timeout");
    return ["episode"];
  });
  await assert.rejects(load(2200), /timeout/);
  assert.deepEqual(await load(12000), { items: ["episode"], stale: false });
  assert.deepEqual(await load(2200), { items: ["episode"], stale: false });
  assert.deepEqual(attempts, [2200, 12000]);
});

test("章節切換精準落在該段起點，無進度及不合法時間不標為播放中", () => {
  const items: [number, string][] = [
    [0, "開始"],
    [25, "下一段"],
    [63, "結尾"],
  ];
  for (const time of [undefined, -1, Infinity, NaN]) assert.equal(chapterAt(items, time), -1);
  assert.equal(chapterAt([], 0), -1);
  assert.equal(chapterAt(items, 0), 0);
  assert.equal(chapterAt(items, 24.99), 0);
  assert.equal(chapterAt(items, 25), 1);
  assert.equal(chapterAt(items, 63), 2);
});
