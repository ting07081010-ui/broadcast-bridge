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
const size = async (width) => {
  await p.setViewportSize({ width, height: width < 600 ? 844 : 940 });
  await p.waitForTimeout(160);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
};
const layout = async () => {
  for (const width of [360, 390, 430, 768, 1024, 1920, 1440]) await size(width);
};
const top = async () => {
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(250);
};
const go = async (path, sel) => {
  await p.goto(base + path, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForSelector(sel);
  await p.waitForTimeout(1800);
};
const waitForPick = async () => {
  for (let i = 0; i < 3; i++) {
    const play = p.locator(".listen-row button:enabled");
    const retry = button("重新載入選聽");
    await play.or(retry).first().waitFor({ timeout: 30000 });
    if (await play.isVisible()) return;
    console.log("retry picks");
    await click(retry);
  }
  await p.waitForSelector(".listen-row button:enabled");
};
try {
  await go("/blog", ".folio-lead");
  await layout();
  await shot("journal");
  await check();
  await size(390);
  await shot("journal-phone");
  await check();
  await p.waitForSelector(".folio-bar button:enabled");
  await click(button("切換為夜間閱讀"));
  await p.waitForSelector('main[data-theme="night-read"]');
  console.log("night selected");
  await size(1440);
  for (const topic of ["body", "spirit", "family", "work", "society", "mood"]) {
    await click(p.locator('.folio-nav a[href="/blog/topic/' + topic + '"]'));
    await p.waitForURL("**/topic/" + topic);
    await p.waitForSelector(".column-pick");
    await waitForPick();
    await top();
    assert.equal(await p.locator("main").getAttribute("data-theme"), "night-read");
    console.log(topic, await p.innerText(".column-pick h2"), await p.innerText(".listen-row a"));
    await layout();
  }
  await shot("column");
  await check();
  await size(390);
  await shot("column-phone");
  await check();
  await p.reload({ waitUntil: "domcontentloaded" });
  await waitForPick();
  assert.equal(await p.locator("main").getAttribute("data-theme"), "night-read");
  const href = await p.locator(".column-pick h2 a").getAttribute("href");
  await click(p.locator(".listen-row button"));
  await playing(1);
  const audio = await p.locator("audio").elementHandle();
  const verify = async () => {
    assert.equal(await p.locator("audio").count(), 1);
    assert.ok(await audio.evaluate((a) => a === document.querySelector("audio") && !a.paused));
    console.log("continuous", new URL(p.url()).pathname, await pos());
  };
  await click(p.locator(".listen-row a"));
  await p.waitForSelector(".episode-reading");
  await verify();
  assert.equal(await p.locator(".episode-reading").getAttribute("href"), href);
  await click(p.locator(".episode-reading"));
  await p.waitForSelector("article h1");
  await top();
  await verify();
  await waitForPick();
  assert.ok((await p.locator(".listen-row button").getAttribute("aria-label")).startsWith("暫停"));
  await shot("night");
  await check();
  await layout();
  await shot("story");
  await click(button("切換為紙感閱讀"));
  await check();
  await click(p.locator('article > a[href="/blog"]'));
  await p.waitForSelector(".folio-nav");
  await click(p.locator('a[href="/blog/archive"]').first());
  await p.waitForSelector("#archive-search");
  await p.fill("#archive-search", "生活");
  await p.press("#archive-search", "Enter");
  await p.waitForURL((url) => url.searchParams.get("q") === "生活");
  await verify();
  await layout();
  await check();
  await go("/blog", ".folio-lead");
  await p.waitForSelector(".folio-bar button:enabled");
  await click(button("切換為夜間閱讀"));
  await p.waitForSelector('main[data-theme="night-read"]');
  await click(p.locator('main a[href^="/blog/week/"]').first());
  await p.waitForURL("**/blog/week/*");
  await p.getByRole("heading", { name: "一週回顧", exact: true }).waitFor();
  assert.equal(await p.locator("main").getAttribute("data-theme"), "night-read");
  assert.equal(await p.innerText("main h1"), "一週回顧");
  await layout();
  await check();
  // Only block the enhancement request. Initial navigation is SSR.
  const block = (route) =>
    route.request().resourceType() === "fetch" ? route.abort() : route.continue();
  await p.route("**/_serverFn/**", block);
  await go("/blog/topic/mood", ".column-pick");
  await button("重新載入選聽").waitFor();
  await p.unroute("**/_serverFn/**", block);
  assert.equal(await p.locator(".listen-row").count(), 0);
  assert.equal(await p.locator(".column-pick h2 a").getAttribute("href"), href);
  assert.ok(
    (await p.locator(".listen-along .folio-link").getAttribute("href")).includes("topic=mood"),
  );
  await waitForPick();
  console.log("recovered");
  await go("/", ".host");
  await layout();
  for (const section of ["journal", "host"]) {
    await p.locator("." + section).scrollIntoViewIfNeeded();
    await p.waitForTimeout(600);
    await p.locator("." + section).screenshot({ path: "home-" + section + ".jpg", quality: 92 });
  }
  await check();
  await size(390);
  await p.locator(".host").screenshot({ path: "host-phone.jpg", quality: 92 });
  console.log("PASS");
} finally {
  await b.close();
}
