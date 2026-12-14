import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:8080";
const site = "https://emting.life";
async function html(path) {
  const res = await fetch(base + path);
  assert.equal(res.status, 200, path);
  return res.text();
}
const urls = [
  ["/", "studio"],
  ["/blog", "journal"],
  ["/blog/archive", "journal"],
  ["/episodes", "studio"],
  ["/podcast-recommendations", "studio"],
  ...["body", "family", "spirit", "mood", "society", "work"].map((t) => ["/blog/topic/" + t, t]),
  ["/episodes/359b8b5d-2223-47c5-8747-5c6752d2f71d", "mood"],
];
for (const [path, art] of urls) {
  const raw = await html(path);
  const head = raw.split("</head>")[0];
  const tags = head.match(/<(?:link|meta) [^>]*>/g);
  for (const [key, value] of [
    ['rel="canonical"', site + path],
    ['property="og:image"', site + "/share/" + art + ".jpg"],
    ['name="twitter:image"', site + "/share/" + art + ".jpg"],
  ]) {
    const matching = tags.filter((t) => t.includes(key));
    assert.equal(matching.length, 1, path + " " + key);
    assert.ok(matching[0].includes('"' + value + '"'), path + " " + matching[0]);
  }
  const structured = Array.from(
    head.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),
    (m) => JSON.parse(m[1]),
  );
  if (path.startsWith("/episodes/"))
    assert.ok(structured.some((s) => s["@type"] === "PodcastEpisode"));
  if (path === "/blog") assert.ok(structured.some((s) => s["@type"] === "CollectionPage"));
  console.log(path, art);
}
const flagged = "/blog/posts/2026-01-05-post-20260105-5cbebb8ac8";
const clean = "/blog/posts/2026-11-27-automatic-financial-habits-425ebb8a";
const sitemap = await html("/sitemap.xml");
assert.ok(sitemap.includes(clean) && !sitemap.includes(flagged));
assert.ok((await html(flagged)).split("</head>")[0].includes("noindex, nofollow"));
assert.ok(!(await html(clean)).split("</head>")[0].includes("noindex"));
console.log("sitemap", sitemap.match(/<loc>https:\/\/emting.life\/blog\/posts\//g).length, "PASS");
