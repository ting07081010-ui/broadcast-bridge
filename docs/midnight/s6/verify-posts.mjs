import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { postPath, toSummary } from "../../../src/lib/blog/posts.ts";
import { readingCopy } from "../../../src/lib/blog/reading-copy.server.ts";
import { detectInternalContamination } from "../../../src/lib/blog/contamination.ts";

const base = process.env.BASE_URL || "http://127.0.0.1:8080";
const snapshot = JSON.parse(
  readFileSync(
    process.argv.slice(2).find((arg) => arg !== "--ssr") || "src/content/blog/snapshot.json",
    "utf8",
  ),
);
const checkServer = process.argv.includes("--ssr");
let count = 0,
  before = 0,
  after = 0;
const review = [];
for (const original of snapshot.posts) {
  const path = postPath(original);
  const copy = readingCopy(original);
  const flagged = detectInternalContamination(original).contaminated;
  if (copy.post === original) {
    if (flagged) review.push(path);
    continue;
  }
  assert.ok(flagged, path);
  assert.ok(!detectInternalContamination(copy.post).contaminated, path);
  const minutes = toSummary(copy.post).readingMinutes;
  count++;
  before += toSummary(original).readingMinutes;
  after += minutes;
  if (checkServer) {
    const response = await fetch(base + "/blog/posts/" + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(html.includes("noindex, nofollow"), path);
    assert.ok(
      !/FINAL_CONTENT_BUNDLE|BLOG_MASTER\.md|步驟1：改寫文章|【待大E補|Image Prompt|編輯與搬運紀錄/i.test(
        html,
      ),
      path,
    );
    assert.ok(html.replaceAll("<!-- -->", "").includes("約 " + minutes + " 分鐘"), path);
    if (copy.notice) assert.ok(html.includes(copy.notice), path);
  }
}
console.log({ count, before, after, review, checkServer });
if (review.length || !count) process.exitCode = 1;
