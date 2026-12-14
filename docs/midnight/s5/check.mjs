import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import axe from "axe-core";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  proxy: process.env.QA_PROXY
    ? { server: process.env.QA_PROXY, bypass: "127.0.0.1,localhost" }
    : undefined,
});
const p = await b.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: "reduce" });
const button = (name) => p.getByRole("button", { name, exact: true });
const click = async (locator) => locator.click({ timeout: 20000 });
const base = process.env.BASE_URL || "http://127.0.0.1:8080";
const pos = () => p.locator("audio").evaluate((a) => a.currentTime);
const playing = async (n = 0) =>
  p.waitForFunction(
    (n) => {
      const a = document.querySelector("audio");
      return !a.paused && a.currentTime > n && a.readyState >= 2;
    },
    n,
    { timeout: 55000 },
  );
const shot = async (name) => p.screenshot({ path: name + ".jpg", quality: 90 });
const check = async () => {
  await p.addScriptTag({ content: axe.source });
  const errs = await p.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      })
    ).violations.map((v) => [v.id, v.nodes[0].target]),
  );
  console.log("axe", JSON.stringify(errs));
  assert.deepEqual(errs, []);
};
p.on("pageerror", (e) => console.log("page error", e.message.slice(0, 160)));
p.on("response", (r) => {
  if (r.request().resourceType() === "media")
    console.log("audio", new URL(r.url()).hostname, r.status());
});
p.on("console", (m) => {
  if (m.type() === "error") console.log("err", m.text().slice(0, 7500));
});
const size = async (width) => {
  await p.setViewportSize({ width, height: width < 600 ? 844 : 940 });
  await p.waitForTimeout(160);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
};
const layout = async () => {
  for (const width of [360, 390, 430, 768, 1024, 1920, 1440]) await size(width);
};
const visit = async (path) =>
  p.goto(base + path, { waitUntil: "domcontentloaded", timeout: 65000 });
const story = "/blog/posts/2026-07-14-post-20260714-338ebb8ac8";
const progress = () =>
  p.locator(".prose").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return -r.top / (r.height - innerHeight);
  });
const read = async () => {
  await size(390);
  await visit(story);
  await p.waitForSelector('article button[aria-label="切換為夜間閱讀"]:enabled', {
    timeout: 55000,
  });
  await click(button("稍後閱讀"));
  await button("已收藏").waitFor();
  await p.locator(".prose").evaluate((el) => {
    const r = el.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * 0.42, behavior: "instant" });
  });
  await p.waitForTimeout(650);
  const saved = await progress();
  console.log("read", saved);
  assert.ok(Math.abs(saved - 0.42) < 0.02);
  await click(button("開啟選單"));
  await click(p.getByRole("dialog").getByText("我的閱讀"));
  await p.waitForSelector("#shelf-content li a");
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector("#shelf-content li a");
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(450);
  console.log("shelf", await p.innerText("#shelf-content li"));
  await shot("shelf");
  await check();
  await layout();
  await shot("desk-shelf");
  await size(390);
  await click(p.locator("#shelf-content li a"));
  await p.waitForSelector("article .prose");
  await p.waitForTimeout(1100);
  console.log("resumed", await progress());
  assert.ok(Math.abs((await progress()) - saved) < 0.025);
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(450);
  await shot("article");
  await check();
  await click(p.locator('article > a[href="/blog"]'));
  await click(p.locator(".shelf-toggle"));
  await click(p.locator("#shelf-content li button"));
  assert.equal(await p.locator("#shelf-content li").count(), 0);
};
const studio = async () => {
  await size(1440);
  const result = await visit("/");
  const html = await result.text();
  assert.ok(html.includes("https://emting.life/share/studio.jpg"));
  console.log("initial episode", html.includes("播放最新一集"));
  await p.waitForSelector(".broadcast button:enabled", { timeout: 55000 });
  await layout();
  await shot("studio5");
  await check();
  await size(390);
  await shot("phone5");
  await click(button("開啟選單"));
  await shot("menu");
  await check();
  await p.keyboard.press("Escape");
  await click(button("播放最新一集"));
  await playing(1);
  await click(p.locator('.studio-links a[href="/blog"]'));
  await p.waitForSelector(".dock");
  await click(button("隨身播放器前進 15 秒"));
  await playing(15);
  const at = await pos();
  await click(button("隨身播放器後退 15 秒"));
  await p.waitForTimeout(350);
  console.log("seek", at, await pos());
  assert.ok(Math.abs(at - (await pos()) - 15) < 2);
  await p.getByRole("slider", { name: "隨身播放進度" }).press("ArrowRight");
  await shot("dock");
  await check();
  await layout();
};
try {
  if (!process.env.ONLY || process.env.ONLY === "read") await read();
  if (!process.env.ONLY || process.env.ONLY === "studio") await studio();
  console.log("PASS");
} finally {
  await b.close();
}
