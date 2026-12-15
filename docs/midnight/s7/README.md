# 午夜廣播室 · Sprint 7

2026-12-15。基於已合併 [#62](https://github.com/ting07081010-ui/broadcast-bridge/pull/62) 的主線 `98f4612`。沒有更新 CMS、部署設定、分析金鑰或正式快照。

![桌機播放器](studio7.webp)

| 首頁 | 章節導聽 |
| --- | --- |
| ![手機首頁](phone7.webp) | ![手機章節](chapters7.webp) |

[桌機章節面板](guide7.webp)

## 播放驗收

- 使用現有 EP045 的 7 個章節，依 GUID、音訊長度及可播放網址決定是否顯示。單集換版、長度不符或沒有導聽資料時隱藏。指示燈在媒體播放時亮起，暫停或等待時回到靜態。
- Chromium 在 320、360、390、430、640、768、901、1024、1440、1920 px 抽查首屏與面板寬度。鍵盤 Enter 展開，Escape 關閉後焦點回到觸發按鈕。章節列點擊高度至少 44 px。桌面及手機展開面板的 axe WCAG 2.0、2.1 A 和 AA 抽查無違規。尚未用實機或真人輔具驗收。
- 已確認開啟面板不載入音檔。選擇第二章從 307 秒開始播放，暫停再開定位正確。減少動態效果下沒有調頻動畫。測試環境完成受信憑證設定後，SoundOn 串流回傳 206，前後 15 秒、跨頁播放、文章重載後續讀 42% 都通過。
- 新增的 open_chapters 與 play_chapter 沿用既有 dataLayer。實測選播事件的 location 為 home，second 為 307。既有 PostHog 測試使用替身，涵蓋無金鑰、換頁、UTM、平台點擊及長文互動。沒有驗證正式分析後台收件。
- Node 24 測試 85 項通過，TypeScript 和建置通過。ESLint 0 錯誤、8 項既有 Fast Refresh 警告。

## 正式站基準

使用 Node fetch 透過測試環境代理讀取 emting.life 的公開頁面。首頁、文章首頁、節目庫、1 月 29 日文章及 sitemap 都回傳 200。四頁各有唯一 canonical 與分享圖，首頁有 PodcastSeries，抽查文章保留 noindex 且沒有已知製作標記。站點地圖有 202 個文章網址。

同一 Node 程序連續三次讀首頁，從呼叫到收到回應標頭分別為 5,919、143、301 ms，解碼後各 82,144 bytes。包含代理、建連及網路耗時，未取得快取命中證據。這組數字不代表訪客的 LCP 或穩定的延遲分布，亦不足以判斷慢在 RSS 或 Worker。後續應分開量測來源站與不同網路的首訪。

## #60 與 Notion 同步

[排程第 73 次執行](https://github.com/ting07081010-ui/broadcast-bridge/actions/runs/49255014567) 於台北時間 12 月 14 日 17:50 完成同步，寫入 302 篇、移除 0 篇、阻擋 0 篇，95 篇命中強特徵。工作紀錄確認文章與媒體已存在於 [#60](https://github.com/ting07081010-ui/broadcast-bridge/pull/60)，依規則略過新 PR。未查到新主線 98f4612 的排程紀錄，這次只確認前一主線的最近成功執行。

本機試合併 `98f4612` 和 `c008954` 無衝突，僅改文章快照。現有 297 篇無改寫或刪除，新增 5 篇。候選快照無網址碰撞、結構錯誤、缺少本地圖片或新增的內部文字命中。95 篇閱讀版仍適用。將試合併樹解開到獨立目錄後，主線原有 84 項測試通過。未合併或關閉任何同步 PR。

| 候選稿 | 編輯檢視與待辦 |
| --- | --- |
| 12/03 家庭 · Ashley Walters | 訪談延伸至親子關係。建議保留節目原始頁，第三方轉錄僅供查找。 |
| 12/02 靈命 · 阿奎那 | 兩筆 Stanford 哲學百科條目分別為現行與典藏版本，建議在文末直接標出年份。 |
| 12/01 心情 · 延遲生活 | 已辨別訪談反思及臨床診斷。確認股東信比喻與作者延伸練習分界。 |
| 12/01 身體 · 記憶重建 | 有研究與訪談出處，建議補上研究 DOI 10.1126/science.1152408 方便讀者檢索。 |
| 12/01 社會 · 青少年網路安全 | 有區分起訴及認罪。建議為台灣讀者補上本地求助管道後再發布。 |

15 個參考連結有 11 個直接回傳 200。兩個 Happy Scribe 頁面回傳 403、Radioguide 回傳 429、PubMed 回傳 203 瀏覽器檢查。另透過網頁索引核對上述四筆標題與 PMID。這屬於可達性與編輯檢查，未逐句查核來源，不據此判定文章已核准。

## 重跑及回退

在根目錄以 Node 24 執行。比對候選稿僅需讀取 Git，不需 Notion 憑證。

```sh
npm ci
node --test src/lib/blog/blog.test.ts src/lib/enian/feed.test.ts src/lib/blog/contamination.test.ts src/lib/analytics/analytics.test.ts
npx tsc --noEmit
npm run lint
npm run build
git fetch origin main sync/blog-20261203-2121
git merge-tree --write-tree 98f4612 c008954
git show c008954:src/content/blog/snapshot.json > /tmp/candidate60.json
node scripts/check-blog-health.ts /tmp/candidate60.json
node docs/midnight/s6/verify-posts.mjs /tmp/candidate60.json
BASE_URL=https://emting.life node docs/midnight/s7/smoke.mjs
npm run dev -- --host 127.0.0.1
```

依 [Sprint 2](../s2/README.md) 準備 Chromium、playwright-core 及 axe-core。從暫存測試目錄執行 [studio.mjs](studio.mjs) 和 [跨頁回歸](../s5/check.mjs)。需有 SoundOn 連線及可辨識章節的最新集。預覽站可將 BASE_URL 指到特定提交再執行 smoke.mjs。

如導聽影響播放，合併前保留主線即可。合併後可從當時的 main 另開修復分支，以 git revert 撤銷本次功能提交，若使用合併提交則以第一父提交為基準撤銷該合併。重跑 Verify 和 smoke，再檢查最新集單鍵播放、跨頁、閱讀清單。不需要變更 Notion 或瀏覽器儲存格式。
