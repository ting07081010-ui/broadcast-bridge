import { chromium } from "playwright-core";
import axe from "axe-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  proxy: process.env.QA_PROXY
    ? { server: process.env.QA_PROXY, bypass: "localhost,127.0.0.1" }
    : undefined,
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.on("pageerror", (e) => console.error("page error", e.message.slice(0, 200)));
  p.on("response", (r) => {
    if (r.request().resourceType() === "media")
      console.log("media", new URL(r.url()).hostname, r.status());
  });
  p.on("requestfailed", (r) => console.log(new URL(r.url()).hostname, r.failure()));
  for (let i = 0; i < 3; i++) {
    await p.goto(process.env.BASE_URL || "http://127.0.0.1:8080/", {
      waitUntil: "domcontentloaded",
    });
    await p.waitForSelector("#schedule");
    await p.waitForTimeout(1200);
    if (await p.locator("audio").count()) break;
  }
  console.log("episode", await p.locator(".broadcast h2").innerText());
  for (const width of [1440, 390, 360, 430, 768, 1024, 1920]) {
    await p.setViewportSize({ width, height: 900 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(220);
    if (width === 390)
      console.log(
        "hero",
        await p.locator(".studio-photo").evaluate((img) => new URL(img.currentSrc).pathname),
      );
    const layout = await p.evaluate(() => [
      document.documentElement.scrollWidth,
      document.body.scrollHeight,
    ]);
    console.log(width, layout);
    assert.equal(width, layout[0]);
    if (width === 1440 || width === 390) {
      await p.screenshot({ path: "home" + width + ".jpg", quality: 86, fullPage: true });
      await p.locator("#schedule").screenshot({ path: "schedule" + width + ".jpg", quality: 86 });
      await p.locator("#about-host").screenshot({ path: "host" + width + ".jpg", quality: 86 });
      await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await p.addScriptTag({ content: axe.source });
      const issues = await p.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
          })
        ).violations.map((v) => [
          v.id,
          v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary]),
        ]),
      );
      console.log("axe", width, issues);
      assert.deepEqual(issues, []);
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const s of await p.locator("#schedule summary").all()) {
    await s.click();
    await s.click();
  }
  await p.locator("header button").first().click();
  await p.getByRole("dialog").waitFor({ timeout: 3000 });
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "hidden", timeout: 3000 });
  console.log("channels and menu OK");
  const audio = p.locator("audio");
  assert.equal(await audio.count(), 1);
  assert.equal(await audio.evaluate((a) => a.paused), true);
  await p.getByRole("button", { name: "播放最新一集" }).click();
  await p.waitForFunction(() => document.querySelector("audio").currentTime > 1, null, {
    timeout: 45000,
  });
  await p.getByRole("button", { name: "暫停最新一集" }).click();
  assert.equal(await audio.evaluate((a) => a.paused), true);
  const pos = () => audio.evaluate((a) => a.currentTime);
  console.log("paused", await pos());
  await p.getByRole("button", { name: "前進 15 秒" }).click();
  assert.ok((await pos()) > 15);
  await p.getByRole("button", { name: "後退 15 秒" }).click();
  await p.getByRole("button", { name: /播放速度/ }).click();
  assert.equal(await audio.evaluate((a) => a.playbackRate), 1.25);
  await p.locator(".tape input").press("ArrowRight");
  await p.locator(".tape input").click({ position: { x: 72, y: 20 } });
  assert.ok((await pos()) > 30);
  console.log("after seek", await pos());
  await audio.evaluate((a) => a.dispatchEvent(new Event("error")));
  await p.getByRole("button", { name: "重試播放" }).waitFor({ timeout: 2000 });
  await p.getByRole("button", { name: "重試播放" }).click();
  await p.waitForFunction(
    () =>
      document.querySelector("audio").currentTime > 0.5 && !document.querySelector("audio").paused,
    null,
    { timeout: 45000 },
  );
  console.log("live audio controls and simulated error OK");
} finally {
  await browser.close();
}
