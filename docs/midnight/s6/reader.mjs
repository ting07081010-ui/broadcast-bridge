import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import axe from "axe-core";

const base = process.env.BASE_URL || "http://127.0.0.1:8080";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.on("console", (m) => {
    if (m.type() === "error" && /hydration|didn't match/i.test(m.text()))
      errors.push(m.text().slice(0, 200));
  });
  const check = async () => {
    await p.addScriptTag({ content: axe.source });
    const violations = await p.evaluate(async () =>
      (
        await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        })
      ).violations.map((v) => [v.id, v.nodes[0].target]),
    );
    assert.deepEqual(violations, []);
  };
  const path = "/blog/posts/2026-01-29-post-20260129-ad0ebb8ac8";
  const response = await p.goto(base + path, { waitUntil: "domcontentloaded", timeout: 90000 });
  assert.equal(response.status(), 200);
  const raw = await response.text();
  assert.match(raw, /noindex, nofollow/);
  assert.doesNotMatch(raw, /FINAL_CONTENT_BUNDLE|改寫文章|BLOG_MASTER\.md|Image Prompt/i);
  const toggle = p.getByRole("button", { name: "切換為夜間閱讀" });
  await p.waitForSelector('article button[aria-label="切換為夜間閱讀"]:enabled', {
    timeout: 60000,
  });
  const contents = p.locator(".story-contents");
  const summary = contents.locator("summary");
  await summary.press("Enter");
  await contents.locator("a").first().waitFor();
  assert.equal(await contents.locator("a").count(), 9);
  for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: width < 600 ? 844 : 940 });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    assert.ok(
      await contents
        .locator("a")
        .evaluateAll((links) =>
          links.every(
            (a) =>
              a.offsetHeight >= 44 && document.getElementById(decodeURIComponent(a.hash.slice(1))),
          ),
        ),
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await summary.evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await check();
  await p.screenshot({ path: "paper.jpg", quality: 90 });
  await toggle.click();
  await p.waitForSelector('[data-theme="night-read"]');
  await summary.evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await p.mouse.move(1, 1);
  await check();
  await p.screenshot({ path: "night.jpg", quality: 90 });
  await contents.locator("a").nth(3).click();
  await p.waitForFunction(() => {
    const y = document.querySelector(".prose :target")?.getBoundingClientRect().top;
    return y >= 55 && y < 140;
  });
  await p.getByRole("link", { name: "回到目錄" }).click();
  await p.waitForFunction(
    () =>
      location.hash === "#story-contents" &&
      document.querySelector("summary#story-contents").getBoundingClientRect().top < 150,
  );
  assert.deepEqual(errors, []);
  console.log("PASS", path, await p.locator(".story-head time + span").innerText());
} finally {
  await browser.close();
}
