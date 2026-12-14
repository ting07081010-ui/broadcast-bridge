# 午夜廣播室｜Sprint 5

[品牌與首屏](studio5.webp) · [文章收藏](article.webp) · [桌機清單](desk-shelf.webp) · [社群分享封面](../../../public/share)

![錄音室](studio5.webp)

| 手機首頁 | 選單 | 我的閱讀 | 隨身播放器 |
| --- | --- | --- | --- |
| ![首屏](phone5.webp) | ![選單](menu.webp) | ![清單](shelf.webp) | ![播放中](dock.webp) |

## 內容確認

2026-12-14 比對設計分支基準 `5d6e0a6`、主線 `b97d16cc` 與 [待審的同步 PR #60](https://github.com/ting07081010-ui/broadcast-bridge/pull/60) 的 `c008954`。主線與設計分支的文章快照逐位元組相同。以下統計限於 GitHub 內的快照，沒有連線改動 Notion。

| 快照 | 通過公開條件 | 最新文章 | 命中內部文字規則 | 可索引文章 |
| --- | ---: | --- | ---: | ---: |
| 設計分支、主線 | 297 | 11 月 27 日 | 95 | 202 |
| PR #60 | 302 | 12 月 3 日 | 95 | 207 |

- PR #60 增加 5 篇，既有文章零改寫、零刪除。未發現重複路徑、文章結構錯誤或缺少本機媒體。候選快照仍需審稿，未匯入本分支。
- [主線 PR #61](https://github.com/ting07081010-ui/broadcast-bridge/pull/61) 已加入內容檢查及更新頻率修正。本分支選擇性沿用規則、相關測試、同步報告、文章網址及站點地圖的索引處理、列表結構化資料、YouTube 連結及每週更新文案。沒有合併主線，也沒有新增 PostHog 追蹤。正式整合前需檢查兩個分支的差異及主線分析設定。
- 95 篇符合規則的文章仍可經封存、週索引與原網址直接閱讀。搜尋引擎收到 noindex, nofollow，這不提供存取控制。規則只供篩選，未逐篇人工定案。3 月 9 日的身體選讀命中內部檔名和圖片提示詞，已改選生物時鐘一文。
- 同步排程設定為台北時間每日 05:17。現有工作流程若沒有內容變化，或已經有相同候選 PR，就不會新增提交。未取得近期完整工作紀錄，因此無法由快照日期確認排程是否失敗。檢查程式以 48 小時提醒複查，未改動排程或發布條件。

## 本機操作

「稍後閱讀」會保存文章。正文超過兩個視窗的長文自動記住最遠進度。從「我的閱讀」點選可回到先前百分比，從一般網址開啟仍可從頭讀。未收藏文章讀完後會離開清單，收藏文章保留到移除。進度依當下版面估算，字級或裝置變動會影響落點。

此瀏覽器的 `enian.reading.v1` 只保存最多 500 筆文章 ID、收藏狀態與進度，不儲存文章內容。清單展開時下載公開索引，在本機比對。不跨裝置同步，清除瀏覽器資料會失去記錄。

## 重跑

依 [Sprint 2](../s2/README.md) 準備 Node 24、playwright-core、axe-core 與 Chromium。以下指令從專案根目錄執行。比較快照為選用項，需能讀取原始 Git 分支。

```sh
node --test src/lib/blog/blog.test.ts src/lib/blog/contamination.test.ts src/lib/enian/feed.test.ts
node scripts/check-blog-health.ts
git fetch origin sync/blog-20261203-2121
git show c008954:src/content/blog/snapshot.json > /tmp/candidate60.json
node scripts/check-blog-health.ts /tmp/candidate60.json
npx tsc --noEmit
npm run lint
npm run build
npm run dev -- --host 127.0.0.1
```

啟動本機伺服器後設定 BASE_URL 和 CHROME_PATH。在安裝測試依賴的目錄執行 [check.mjs](check.mjs) 及 [seo.mjs](seo.mjs)。前者需要真實 RSS 與公開音檔連線，後者會檢查本版本的單集、乾淨文章與命中規則的範例。重製分享圖時，從專案根目錄執行 [covers.mjs](covers.mjs)，使用 Noto Serif CJK TC 字體並覆寫分享圖與圖示。

## 2026-12-14 驗收紀錄

- Node 24 的 76 項測試、TypeScript 與正式建置通過。ESLint 沒有錯誤，保留 8 項既有 Fast Refresh 警告。建置仍會提示相依套件選項、模組指令與 Wrangler 入口覆寫。沒有在 Cloudflare 上部署驗證。
- 使用相同快照與台北時間 12 月 14 日，舊版首頁取得的完整文章索引為 5,922 bytes，新版僅取四篇為 1,910 bytes。這是伺服器函式資料以 JSON.stringify 序列化後的 UTF-8 大小，四篇內容相同。不是整頁傳輸量或載入秒數。前端主要 JS 約 144 KB gzip。
- 桌機與手機以 Chromium 檢查 360、390、430、768、1024、1440、1920 px，首頁、閱讀清單及播放中的文章首頁沒有整頁水平溢出。axe 抽查首頁、選單、清單、單篇及隨身播放器，WCAG 2.0／2.1 A、AA 未回報違規。未使用實機或真人輔具。
- 在 390 px 視窗收藏心情文章，讀至 42% 後透過選單進入清單、重新載入、點選續讀，進度仍為 42%。測試也涵蓋移除記錄、真實 SoundOn 串流、跨頁、前後 15 秒及鍵盤操作進度條。
- 12 個路徑逐一驗證伺服器產出的 canonical、Open Graph 與 Twitter 圖片網址。另抽查節目與文章列表的 JSON-LD、兩篇文章的 robots 設定及 202 個文章網址。正式平台快取與實際分享結果未驗證。
- 一輪開發模式的換頁測試記錄過 React hydration 屬性警告。另測首次無節目資料、快取命中重載與完整流程均未重現，尚未確認根因。Tailwind 已排除測試檔與大型快照，避免把測試引用字串編成 CSS 規則。
