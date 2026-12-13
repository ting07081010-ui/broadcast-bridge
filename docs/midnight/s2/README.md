# 午夜廣播室｜Sprint 2 驗收

基準為 `59528827`。以下為本機開發版 Chromium 搭配 SoundOn 公開資料的畫面。正式站未變更。

![收聽節目與底部播放器](archive.webp)

| 手機單集庫 | 單集與作者原文 | 邊聽邊讀 |
|---|---|---|
| ![單集庫](mobile.webp) | ![單集介紹](episode-mobile.webp) | ![文章與隨身播放器](reading.webp) |

![桌機單集頁](detail.webp)

## 驗收結果

- Node 24 共 61 項測試通過。TypeScript、正式建置通過，ESLint 0 錯誤、8 項既有 Fast Refresh 警告。
- 測試時 RSS 有 120 集，首頁只傳前 8 集。單集庫每次顯示 20 集，搜尋會查全部標題、季別、集號、關鍵字和介紹前 160 字。連續輸入 EP044 通過，AI 命中 30 集，社會主題命中 40 集。數量隨 RSS 變動。
- 首頁按下播放才載入音訊。SoundOn 先回傳 302，再由媒體主機回傳 206。從首頁經文章列表、文章、手機導覽進入單集庫與單集頁，檢查相同音訊元素、播放狀態與時間。回首頁時底欄收合，捲過主播放鍵後再次出現，返回單集庫時進度持續前進。檢查範圍限於串流片段，未聽完全段。
- 暫停 EP044 並用鍵盤移到 450 秒，重整後保持靜音，按下續聽回到 7 分 30 秒。再播 EP043 從頭開始，切回 EP044 保留進度。另測試收藏、稍後收聽、繼續收聽與展開到 40 集。
- 單集庫在 360、390、430、768、1024、1440、1920px 未出現整頁橫向溢出。單集庫與單集頁在 390、1440px 的 axe WCAG 2.0 和 2.1 A、AA 自動檢測未回報違規。尚需 iOS Safari、Android Chrome 實機與螢幕閱讀器驗收。

## 如何重跑

在專案根目錄啟動開發伺服器。建置和瀏覽器測試都不需寫入正式服務。

```sh
npm ci
node --test src/lib/blog/blog.test.ts src/lib/enian/feed.test.ts
npx tsc --noEmit
npm run lint
npm run build
npm run dev -- --host 127.0.0.1
```

另一個終端機從專案根目錄複製 [check.mjs](check.mjs) 至暫存目錄。設定本機 Chrome 執行檔路徑與實際連接埠。測試使用全新的瀏覽器情境，會讀取公開 RSS 與前兩集音訊，並在暫存目錄輸出 JPG。網路環境需要代理時可設定 QA_PROXY。

```sh
qa=$(mktemp -d)
cp docs/midnight/s2/check.mjs "$qa/"
cd "$qa"
npm install --no-save playwright-core@1.66.0 axe-core@4.14.1
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  BASE_URL=http://127.0.0.1:8080 node check.mjs
```

## 內容與資料邊界

- `/episodes` 顯示當下 RSS 提供的節目。若舊集移出 RSS，該集可能無法繼續開啟。文章和單集依六個主題互連，標題與關鍵字的規則可能漏分或誤分。介紹摘錄最多 850 字，另提供原始單集連結。
- `enian.listening.v1` 在瀏覽器本機依 GUID 保存收藏、稍後收聽、秒數與更新時間。若禁止儲存，僅保留本頁工作階段。未做跨裝置同步，重新整理不會自動出聲。最後三秒視為聽完。
- 首頁刻度仍為裝飾，進度使用媒體時間。本次沒有生成音訊波形、章節、逐字稿或 AI 摘要。可單獨撤銷本次提交回到 Sprint 1.1，不需遷移資料。
