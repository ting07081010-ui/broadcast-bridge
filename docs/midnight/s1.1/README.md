# 午夜廣播室｜Sprint 1.1 驗收

基準 f0c79d3。保留 main、既有 Notion 資料與正式站部署。圖像來自開發版 Chromium 截圖，EP044 為測試期間 RSS 傳回的首集。

![新版桌面首屏與節目單](studio1440.webp)

| 手機首屏 | 週一至週六 | 主持人 |
|---|---|---|
| ![手機首頁](studio390.webp) | ![節目單](schedule390.webp) | ![大 E](host390.webp) |

![主持人區](host1440.webp)

## 驗收結果

- Node 24，56 項測試全數通過，包括快取過期、錯誤與恢復。TypeScript、正式建置通過，ESLint 0 錯誤與 8 個既有 Fast Refresh 警告。
- Chromium 下 360、390、430、768、1024、1440、1920px 均未出現整頁橫向溢出。手機選單與六個頻道開合通過。axe 在 390 與 1440px 的 WCAG 2.0、2.1 A/AA 自動掃描沒有回報違規，仍需真人操作及螢幕閱讀器測試。
- SoundOn EP044 從 rss.soundon.fm 回傳 302 至 filesb.soundon.fm，回傳 206。播放超過 1 秒後暫停，測試正負 15 秒、1.25 倍速、鍵盤及點選進度到 465 秒。手動觸發 error 事件後重試，真實音訊恢復播放。測試僅確認串流及媒體時間，沒有聽完全段。
- 設計採用暖光錄音室、六張頻道情境圖及黑膠唱片插畫。主持人自述為編輯提案，請於發布前確認。尚未進行 iOS Safari 與 Android 實機驗收。

## 手機 Lighthouse

使用同一台本機的 Node 預覽轉接程式載入正式建置的 Worker fetch 與靜態檔，先開首頁暖機，再以 Lighthouse 13.8 預設行動模擬各量一次。傳統 vite preview 未找到 dist/server/server.js，Wrangler 在此環境無法列舉網路介面。這組數據不代表正式站、冷啟動或真實使用者分布。

| 指標 | 原尺寸主圖 | 加入 860px 選項 |
|---|---:|---:|
| 效能 | 95 | 98 |
| 無障礙 | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 2.8 秒 | 2.0 秒 |
| CLS | 0 | 0 |
| 總阻塞時間 | 0 ms | 10 ms |

[量測摘要](metrics.json) 含實際載入的主圖與測量數值。快取僅存於單一執行個體，跨區或重啟後需重新讀取。

## 重跑

在專案根目錄使用 Node 24。依序執行以下指令，最後一行啟動開發伺服器。

```sh
npm ci
node --test src/lib/blog/blog.test.ts src/lib/enian/feed.test.ts
npx tsc --noEmit
npm run lint
npm run build
npm run dev -- --host 127.0.0.1
```

在另一個終端機使用已安裝的 Chrome 或 Chromium，設定 CHROME_PATH 為執行檔完整路徑。測試會連線到公開 RSS 並短暫播放，網路狀態及集數會隨時間改變。若開發伺服器使用其他連接埠請設定 BASE_URL。以下腳本把瀏覽器測試相依套件及截圖放在暫存目錄。

```sh
qa_dir=$(mktemp -d)
cp docs/midnight/s1.1/check.mjs "$qa_dir/"
cd "$qa_dir"
npm install --no-save playwright-core@1.66.0 axe-core@4.14.1
node check.mjs
```

另可對本機建置預覽執行下列檢查，PREVIEW_URL 指向預覽首頁。

```sh
npx lighthouse@13.8.0 "$PREVIEW_URL" --only-categories=performance,accessibility,seo --output=json --output-path=./report.json
```
