import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const base = process.argv[2] || "http://127.0.0.1:8080";
const ep = "/episodes/c1647a3c-a6a5-4474-a6a2-82b701704ac4";
const posts = [
  "/blog/posts/2026-10-31-draft-1151031-40aebb8ac86a80b682fcf50da3def69a",
  "/blog/posts/2026-11-21-social-engineering-awareness-41febb8a",
];
const rec = "/podcast-recommendations";
const xml = await (await fetch(base + "/sitemap.xml")).text();
for (const path of ["/", "/episodes", rec, ...posts]) {
  const section = xml
    .split("<url>")
    .find((x) => x.includes("https://emting.life" + path + "</loc>"));
  assert.ok(section, path);
  assert.equal(section.includes("<lastmod>"), posts.includes(path));
}
console.log("sitemap OK");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(8000);
    page.on("pageerror", (err) => console.error(err.message));
    for (const [i, path] of [rec, ep, ...posts].entries()) {
      const response = await page.goto(base + path, { waitUntil: "load" });
      const html = await response.text();
      await page.waitForLoadState("networkidle");
      console.log(
        width,
        response.status(),
        await page.title(),
        await page.locator("h1").allTextContents(),
      );
      await page.screenshot({ path: "view-" + width + "-" + i + ".jpg" });
      assert.equal(response.status(), 200);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      assert.equal(
        await page.locator('link[rel="canonical"]').getAttribute("href"),
        "https://emting.life" + path,
      );
      if (path === rec) {
        assert.doesNotMatch(html, /親自挑選|主持人私藏|資安新聞週報/);
        const cards = page.locator('[data-event="click_podcast_rec"]');
        assert.equal(await cards.count(), 8);
        await page.getByRole("button", { name: "科技與商業", exact: true }).click();
        await page.waitForFunction(
          () => document.querySelectorAll('[data-event="click_podcast_rec"]').length === 3,
        );
      } else {
        for (const dest of [ep, ...posts].filter((x) => x !== path))
          assert.ok(html.includes('href="' + dest + '"'), dest);
        if (path === ep) {
          assert.match(html, /先別匯款/);
          assert.match(await page.title(), /AI 詐騙/);
          await page
            .locator('[aria-label="回撥練習"]')
            .screenshot({ path: "practice-" + width + ".jpg" });
        }
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
