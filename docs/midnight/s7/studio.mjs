import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import axe from "axe-core";
const base = process.env.BASE_URL || "http://127.0.0.1:8080";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  proxy: process.env.QA_PROXY
    ? { server: process.env.QA_PROXY, bypass: "127.0.0.1,localhost" }
    : undefined,
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.on("console", (m) => {
    if (m.type() === "error" && /hydration|didn't match/i.test(m.text()))
      errors.push(m.text().slice(0, 200));
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const trigger = button("章節導聽");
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
  await p.goto(base, { waitUntil: "domcontentloaded", timeout: 90000 });
  await p.waitForSelector(".broadcast > button:enabled", { timeout: 60000 });
  await trigger.waitFor();
  const shot = async (name) => p.screenshot({ path: name + ".jpg", quality: 92 });
  const silent = async () =>
    assert.equal(
      await p.locator("audio").evaluate((a) => a.paused && !a.hasAttribute("src")),
      true,
    );
  await silent();
  await shot("studio7");
  await trigger.press("Enter");
  const dialog = p.getByRole("dialog");
  await dialog.waitFor();
  const rows = dialog.locator("ol button");
  assert.ok((await rows.count()) >= 2);
  await silent();
  await shot("guide7");
  await check();
  await p.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await trigger.evaluate((el) => el === document.activeElement));
  for (const width of [320, 360, 430, 640, 768, 901, 1024, 1440, 1920, 390]) {
    await p.setViewportSize({ width, height: width <= 640 ? 844 : 940 });
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    if (width === 390) await shot("phone7");
    await trigger.click();
    await dialog.waitFor();
    assert.ok(
      await dialog.evaluate(
        (el) => el.scrollWidth === el.clientWidth && el.getBoundingClientRect().top >= 0,
      ),
    );
    assert.ok(await rows.evaluateAll((nodes) => nodes.every((el) => el.offsetHeight >= 44)));
    if (width === 390) break;
    await button("關閉章節導聽").click();
  }
  await shot("chapters7");
  await check();
  await silent();
  const at = Number(await rows.nth(1).getAttribute("data-second"));
  assert.ok(at > 0);
  await rows.nth(1).click();
  await dialog.waitFor({ state: "hidden" });
  await p.waitForFunction(
    (n) => {
      const a = document.querySelector("audio");
      return !a.paused && a.readyState >= 2 && a.currentTime >= n && a.currentTime < n + 10;
    },
    at,
    { timeout: 55000 },
  );
  await p.waitForSelector('.studio-meta[data-playback="playing"]');
  assert.equal(
    await p.locator(".dial strong").evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await button("暫停最新一集").click();
  await trigger.click();
  assert.equal(
    await dialog.locator('button[aria-current="step"]').getAttribute("data-second"),
    String(at),
  );
  const event = await p.evaluate(() => window.dataLayer.find((e) => e.event === "play_chapter"));
  assert.equal(event.second, String(at));
  assert.equal(event.location, "home");
  assert.deepEqual(errors, []);
  console.log("PASS", event, await rows.count(), "chapters");
} finally {
  await b.close();
}
