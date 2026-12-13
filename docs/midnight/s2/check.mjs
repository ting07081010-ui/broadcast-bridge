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
  if (m.type() === "error") console.log("err", m.text().slice(0, 150));
});
try {
  for (let i = 0; i < 3; i++) {
    await p.goto(base + "/", { waitUntil: "domcontentloaded" });
    await p.waitForSelector("h1");
    if (await button("播放最新一集").count()) break;
  }
  assert.equal(await p.locator("audio").count(), 1);
  assert.equal(await p.locator("audio").getAttribute("src"), null);
  await click(button("播放最新一集"));

  await playing(1);
  let audio = await p.locator("audio").elementHandle();
  const verify = async () => {
    assert.equal(
      await audio.evaluate((a) => a === document.querySelector("audio") && !a.paused),
      true,
    );
    console.log("continuous", new URL(p.url()).pathname, await pos());
  };
  await verify();
  await click(p.locator('header a[href="/blog"]').first());
  await p.waitForURL("**/blog");
  await p.waitForSelector(".dock");
  await verify();
  await click(p.locator('main a[href^="/blog/posts/"]').first());
  await p.waitForSelector("article h1");
  await verify();
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("reading");
  await click(button("開啟選單"));
  await click(p.getByRole("dialog").getByText("收聽節目"));
  await p.waitForSelector(".tracks");
  await verify();
  console.log(await p.innerText(".archive-note"));
  await shot("mobile");
  await check();
  for (const width of [360, 390, 430, 768, 1024, 1920, 1440]) {
    await p.setViewportSize({ width, height: 920 });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    assert.equal(sw, width);
  }
  await shot("archive");
  await check();
  const row = p.locator(".tracks li").first();
  await click(row.getByRole("button", { name: "收藏" }));
  await click(row.getByRole("button", { name: "稍後收聽" }));
  await click(button("我的收藏"));
  await p.waitForURL("**/*view=favorite*");
  assert.equal(await p.locator(".tracks li").count(), 1);
  await click(button("所有單集"));
  await p.waitForFunction(() => document.querySelectorAll(".tracks li").length > 1);
  const search = p.getByRole("searchbox");
  await search.pressSequentially("EP044");
  await p.waitForTimeout(500);
  console.log("typed", await search.inputValue(), p.url());
  assert.equal(await search.inputValue(), "EP044");
  await search.fill("AI");
  await p.waitForURL("**/*q=AI*");
  console.log("search", await p.innerText(".archive-note"));
  await search.fill("");
  await p.waitForFunction(() => !location.search);
  await click(row.locator("a.track-copy"));
  await p.waitForSelector(".liner h1");
  await verify();
  await shot("detail");
  await check();
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("episode-mobile");
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await check();
  await p.setViewportSize({ width: 1440, height: 920 });
  await click(button("暫停收聽"));
  await p.locator(".dock input").press("Home");
  for (let i = 0; i < 3; i++) await p.locator(".dock input").press("PageUp");
  await p.waitForTimeout(700);
  const saved = await pos();
  assert.ok(saved > 20);
  console.log("saved", saved);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector(".liner .record-play");
  await p.waitForSelector(".liner .record-play:enabled");
  audio = await p.locator("audio").elementHandle();
  assert.equal(await p.locator("audio").evaluate((a) => a.paused), true);
  assert.equal(await p.locator(".marks [aria-pressed=true]").count(), 2);
  console.log("restored", await p.innerText(".record-play"));
  await click(p.locator(".record-play"));
  await playing(saved - 1);
  console.log("resume", await pos());
  assert.ok(Math.abs((await pos()) - saved) < 5);
  await click(p.locator(".liner").locator("..").getByText("所有單集", { exact: true }));
  await p.waitForSelector(".tracks");
  const other = p.locator(".tracks li").nth(1);
  await click(other.locator("button.round-play"));
  await playing(0.5);
  await verify();
  assert.ok((await pos()) < 20);
  await click(row.locator("button.round-play"));
  await playing(saved - 1);
  await verify();
  assert.ok(Math.abs((await pos()) - saved) < 12);
  await click(p.locator('header a[href="/"]').first());
  await p.waitForSelector("#first-listen");
  await p.waitForSelector(".dock", { state: "hidden" });
  await verify();
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForSelector(".dock");
  await verify();
  await click(p.locator('header a[href="/episodes"]').first());
  await p.waitForSelector(".tracks");
  await verify();
  await click(button("關閉播放器"));
  await click(button("繼續收聽"));
  await p.waitForURL("**/*view=resume*");
  await p.waitForFunction(() =>
    document.querySelector(".tracks li button.round-play")?.ariaLabel.startsWith("續聽"),
  );
  await click(button("稍後收聽").first());
  await p.waitForURL("**/*view=later*");
  assert.equal(await p.locator(".tracks li").count(), 1);
  await click(button("所有單集"));
  await p.waitForFunction(() => document.querySelectorAll(".tracks li").length === 20);
  await click(p.locator(".load-more"));
  await p.waitForFunction(() => document.querySelectorAll(".tracks li").length === 40);
  await click(p.locator(".topics button").last());
  await p.waitForURL("**/*topic=society*");
  await p.waitForSelector(".tracks li");
  console.log("topic", await p.innerText(".archive-note"));
  assert.equal(await p.locator("audio").evaluate((a) => a.paused), true);
  console.log("OK");
} finally {
  await b.close();
}
