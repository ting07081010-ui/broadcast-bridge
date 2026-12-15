# S8 選聽與回撥練習

2026-12-15 核對。保留既有網址，不改 Notion 和 SoundOn。推薦頁連到各節目公開介紹，移除無法確認來源的「恩典時刻」及個人背書。科技類依 [曼報](https://manny-li.com/) 與 [星箭廣播製作方](https://blog.starrocket.io/posts/introducing-star-rocket-podcast/) 說明，其餘六個節目直接連 Apple Podcasts。

單集依 [SoundOn RSS](https://feeds.soundon.fm/podcasts/58307692-4c89-43fa-b4e0-43f6e6fdc152.xml) 的單集簡介整理。例句與職場覆核流程是編輯補充。另參考 [中華郵政](https://www.post.gov.tw/post/internet/Anti-Fraud/common_practices.jsp) 與 [警方提醒](https://www.penghu.gov.tw/phpb/home.jsp?act=view&dataserno=11510270011&id=331&mserno=201706260001)。兩篇選讀的標題與摘要只覆蓋已核對的來源版本。遇到新版本，請重新確認內容與連結是否仍相關。

## 重跑檢查

使用 Node 24 執行 CI 的 npm ci、測試、型別檢查、lint 和建置。另在獨立的暫存目錄安裝 playwright-core，複製 check.mjs 到該目錄並執行 `CHROME_PATH=/path/to/chromium node check.mjs http://127.0.0.1:8080`。需要可讀取 SoundOn 的網站伺服器。檢查推薦分類、原始 HTML 連結、canonical、手機和桌面寬度與 sitemap 修改日期。

## 上線後 28 天

以正式站發布日 D 為界，記錄版本、四頁 canonical 和發布時間。用 GSC 同一時區比較 D−28 至 D−1 與 D+1 至 D+28，排除發布日。等資料完整再匯出。

- 逐頁記錄曝光、點擊、CTR、平均排名，並分開看品牌詞、AI 詐騙、家人借錢與社交工程等可見查詢。保留未篩選總數。
- 逐頁比對可取得的搜尋來源瀏覽與播放事件。Direct 單列，缺資料記為未知。
- 若仍無曝光，先檢查索引、canonical、SSR 及連結。曝光增加但無點擊時，比對搜尋結果實際標題與查詢意圖。低樣本僅記錄方向，避免歸因於單一修改。
