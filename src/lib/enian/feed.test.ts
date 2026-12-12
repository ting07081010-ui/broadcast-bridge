import assert from "node:assert/strict";
import { test } from "node:test";
import { cachedFeed, fetchFeed } from "./feed.ts";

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
