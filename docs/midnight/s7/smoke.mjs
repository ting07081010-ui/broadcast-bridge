import { strict as assert } from "node:assert";
const origin = process.env.BASE_URL || "http://127.0.0.1:8080";
const site = "https://emting.life";
const pages = [
  "/",
  "/blog",
  "/episodes",
  "/blog/posts/2026-01-29-post-20260129-ad0ebb8ac8",
  "/sitemap.xml",
];
for (const path of pages) {
  const before = performance.now();
  const res = await fetch(origin + path, { signal: AbortSignal.timeout(30000) });
  const ms = Math.round(performance.now() - before);
  assert.equal(res.status, 200, path);
  const html = await res.text();
  const head = html.split("</head>")[0];
  if (path === "/sitemap.xml") {
    assert.ok(!html.includes(pages[3]));
    console.log("article URLs", html.match(/<loc>https:\/\/emting.life\/blog\/posts\//g)?.length);
  } else {
    const canonical = head.match(/<link [^>]*rel="canonical"[^>]*>/g);
    assert.equal(canonical?.length, 1, path);
    assert.ok(canonical[0].includes('"' + site + path + '"'), path);
    assert.ok(head.includes('property="og:image"'), path);
    if (path === "/") {
      assert.match(head, /PodcastSeries/);
      assert.ok(html.includes("MIDNIGHT RADIO"));
      console.log("chapter button", html.includes('aria-label="章節導聽"'));
    }
    if (path.startsWith("/blog/posts/")) {
      assert.match(head, /noindex, nofollow/);
      assert.doesNotMatch(html, /FINAL_CONTENT_BUNDLE|BLOG_MASTER\.md|步驟1：改寫文章/i);
    }
  }
  console.log(path, res.status, ms, "ms to headers", Buffer.byteLength(html), "decoded bytes");
}
