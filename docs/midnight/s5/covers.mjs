import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
const out = resolve("public/share");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const uri = (file) =>
  "data:image/" +
  (file.endsWith("svg") ? "svg+xml" : "webp") +
  ";base64," +
  readFileSync(resolve("public", file)).toString("base64");
const editions = {
  studio: ["世界很吵，", "我們慢慢聊。", "大 E 主持　 /　 中文 PODCAST"],
  journal: ["每日碎念", "把想法寫慢一點。", "六個主題　 /　 每日碎念"],
  body: ["身體", "把身體當第一個家", "每日碎念　 /　 01"],
  mood: ["心情", "為情緒留一個頻道", "每日碎念　 /　 02"],
  spirit: ["靈命", "在噪音裡調回頻率", "每日碎念　 /　 03"],
  family: ["家庭", "最近的人，最需要慢說", "每日碎念　 /　 04"],
  work: ["事業", "工作和生活的選擇", "每日碎念　 /　 05"],
  society: ["社會", "人與人之間的距離", "每日碎念　 /　 06"],
};
try {
  for (const [key, [title, line, category]] of Object.entries(editions)) {
    const studio = key === "studio",
      light = key === "journal";
    const art = studio ? "studio.webp" : light ? "after-hours.webp" : "editions/" + key + ".webp";
    await page.setContent(`<html lang="zh-Hant"><style>
 body{margin:0;color:${light ? "#241b11" : "#fff1de"};background:${light ? "#f4efe6" : "#171411"};font-family:"Noto Serif CJK TC",serif;--ink:${light ? "#7f4521" : "#ffbf82"}}
 body:after{content:"";position:absolute;inset:0;z-index:-1;${studio ? "" : "inset:55px 54px auto auto;width:520px;height:520px;"}background:${studio ? "linear-gradient(90deg,#0e0b09 10%,#0e0b09d1 36%,transparent 70%)," : ""}url("${uri(art)}") center/cover no-repeat;}
 main{margin:60px 72px} header,footer{display:flex;align-items:center;gap:20px}header{font-size:36px;font-weight:700} b,footer,small{font:600 21px monospace;letter-spacing:3px;color:var(--ink)}
 small{display:block;margin-top:88px}h1{font-size:${studio ? 85 : 98}px;line-height:1.22;margin:24px 0 10px}
 strong{font-size:${studio ? 80 : 42}px;color:var(--ink)}footer{position:absolute;bottom:58px}
 footer:before{content:"";width:48px;border-top:2px solid}
 </style><main><header><img width="58" height="58" src="${uri("mark.svg")}">E 人 I 碎念 <b>MIDNIGHT RADIO</b></header><small>${category}</small><h1>${title}</h1><strong>${line}</strong><footer>EMTING.LIFE</footer></main></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: resolve(out, key + ".jpg"), quality: 89 });
  }
  await page.setContent(
    `<style>body{margin:0}</style><img src="${uri("mark.svg")}" width="180" height="180">`,
  );
  await page.screenshot({
    path: resolve("public/favicon.png"),
    omitBackground: true,
    clip: { x: 0, y: 0, width: 180, height: 180 },
  });
} finally {
  await browser.close();
}
