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
const viewport = async (width) => {
  await p.setViewportSize({ width, height: width <= 430 ? 844 : 940 });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
};
const readyImages = async (selector) =>
  p.locator(selector).evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
const visit = async (path) => {
  for (let i = 0; i < 3; i++) {
    await p.goto(base + path, { waitUntil: "domcontentloaded", timeout: 60000 });
    await p.waitForSelector("h1");
    if (await p.locator(".pick-grid,.liner,.tracks").count()) return;
  }
  throw Error("RSS unavailable");
};
try {
  await visit("/");
  await p.waitForSelector(".pick-controls button:enabled");
  const tiles = p.locator(".pick-grid button");
  assert.equal(await tiles.count(), 6);
  const urls = new Set();
  await readyImages(".pick-grid img, .studio-photo");
  await shot("studio");
  for (let i = 5; i >= 0; i--) {
    await click(tiles.nth(i));
    assert.equal(await tiles.nth(i).getAttribute("aria-pressed"), "true");
    urls.add(await p.locator(".pick-controls a").getAttribute("href"));
  }
  assert.equal(urls.size, 6);
  assert.equal(await p.locator("audio").getAttribute("src"), null);
  console.log("six selections", urls.size);
  for (const w of [360, 390, 430, 768, 1024, 1920, 1440]) {
    await viewport(w);
    if (w === 390 || w === 1440) {
      const section = p.locator(".first-picks");
      await section.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await section.screenshot({ path: "picks" + w + ".jpg", quality: 92 });
      await check();
    }
  }
  await click(p.locator(".pick-controls a"));
  await p.waitForSelector(".guide");
  await readyImages(".artwork img");
  assert.equal(await p.locator(".tape i").count(), 108);
  for (const w of [360, 390, 430, 768, 1024, 1920, 1440]) {
    await viewport(w);
    if (w === 390 || w === 1440) {
      await p.evaluate(() => scrollTo(0, 0));
      await shot("guide" + w);
      await check();
    }
  }
  const jump = p.locator(".guide button").nth(1);
  await click(jump);
  await playing(120);
  assert.ok(Math.abs((await pos()) - 121) < 5);
  console.log("chapter", await pos());
  await click(p.locator(".guide button").first());
  await p.waitForFunction(() => document.querySelector("audio").currentTime < 4);
  await playing(0.2);
  console.log("restart", await pos());
  await click(button("暫停收聽"));
  await click(p.locator(".guide button").nth(2));
  await playing(244);
  assert.ok(Math.abs((await pos()) - 245) < 5);
  console.log("resume chapter", await pos());
  await click(p.locator('header a[href="/"]').first());
  await p.waitForSelector(".pick-grid");
  const src = await p.locator("audio").getAttribute("src");
  await click(tiles.nth(2));
  assert.equal(await p.locator("audio").getAttribute("src"), src);
  assert.equal(await p.locator("audio").evaluate((a) => a.paused), false);
  await click(button("關閉播放器"));
  await click(p.locator(".pick-controls button"));
  await playing(0.3);
  assert.notEqual(await p.locator("audio").getAttribute("src"), src);
  await click(button("關閉播放器"));
  await click(p.locator(".pick-heading a"));
  await p.waitForSelector(".tracks");
  await readyImages(".topics img");
  await shot("archive");
  await click(p.locator(".topics button").nth(3));
  await p.waitForURL("**/*topic=spirit*");
  await click(p.locator(".track-copy").first());
  await p.waitForSelector(".artwork img");
  console.log("OK");
} finally {
  await b.close();
}
