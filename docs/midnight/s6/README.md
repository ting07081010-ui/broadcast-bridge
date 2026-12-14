# 午夜廣播室 · Sprint 6

2026-12-14，設計分支 [PR #62](https://github.com/ting07081010-ui/broadcast-bridge/pull/62)。本次保留主線的 Notion 快照，沒有發布新的文章。

## PR 故障與重現

1. 在設計稿 `b4b3e16` 與主線 `b97d16c` 執行 `git merge-tree --write-tree b4b3e16 b97d16c` 會重現六處衝突。兩邊都修改了 CMS 說明、廣播首頁、文章首頁、文章資料與兩個路由。修正提交 `a4829ff` 將主線帶入設計分支，保留午夜廣播室的版面、選讀及分享圖，並帶入 #61 的 Verify、分析模組及文章標記。未設定金鑰。可用 `git merge-base --is-ancestor b97d16c HEAD` 確認祖先關係。
2. [Verify](https://github.com/ting07081010-ui/broadcast-bridge/actions/runs/49281944567) 通過後，Workers 建置在安裝階段失敗。紀錄顯示 Bun 1.4.4 執行凍結安裝時發現 React Start 宣告從 ^1.167.14 改成 1.167.39。舊鎖檔也沒有 PostHog。專案已宣告 npm 10.9.2，Actions 執行 npm ci。提交 `35752b3` 移除過期的 bun.lock，保留 package-lock.json。重建紀錄確認 Workers 改用 npm clean-install，預覽成功，[Verify](https://github.com/ting07081010-ui/broadcast-bridge/actions/runs/49282279714) 亦通過。後續只維護 npm 鎖檔。

## 文章閱讀版

原快照 297 篇。95 篇命中內部文字規則，202 篇可索引。先按文章網址比對 [閱讀版範圍](../../../src/content/blog/reader-edits.json)，再計算原始 blocks 的 JSON 序列化 SHA-256。每組範圍從 0 起算，含開始位置、不含結束位置。區塊內容或順序有變就不套用。這些設定只影響伺服器送出的閱讀版、目錄和估讀時間。原文、發布條件與索引判斷保留。每次同步須重跑檢查，若版本變動且仍命中規則，原文中的製作資料可能再次顯示。

- 91 篇保留前段正文，移除後接的製作流程，包含 3 篇尾端的校對用 PDF 連結。3 月 13 日有額外的社群內容，切點提前至第一篇結論後。
- 2 月 14 日、6 月 15 日、6 月 24 日分段保留插圖與連貫正文。6 月 15 日有多組改寫內容，閱讀版選用含長者早餐建議的版本，仍需作者確認。
- 10 月 9 日保留史料待查的讀者提示，略去待補出處的引言與編輯搬運紀錄。這次未查核史實、健康建議或文章論點。

95 篇合計估讀時間由 2,262 分鐘降至 383 分鐘，沿用每篇中英文計數及取整規則，只反映閱讀版文字量。原始快照仍可被存取，noindex 不具保密效果。上線前應在 Notion 校訂並重跑同步。撤銷單篇處理可移除對應的閱讀版記錄，原始版本會重新顯示。

## 同步 PR 核對

[範圍](heads.tsv) 逐列為 PR 編號、完整提交、分支、說明有無 Blocked posts。這是 12 月 14 日查得的 40 個待審同步 PR。[結果](compared.tsv) 的增刪改以移到 #60 時的差異計算，文章按 ID 比對，媒體按路徑和 Git 物件比對。sameAs 僅在文章陣列含順序與整個媒體目錄一致時標記，忽略快照時間。PR 警告與討論須另外核對。

| 代表 PR | 文章 | 相同內容的其他 PR |
| --- | ---: | --- |
| #60 | 302 | 無 |
| #59 | 301 | 無 |
| #57 | 294 | 無 |
| #56 | 290 | 無，另有 1 篇與 #60 不同 |
| #54 | 285 | 無 |
| #50 | 224 | #34 至 #49 |
| #32 | 187 | #19 至 #31 |
| #17 | 95 | #14 至 #16 |

40 份快照有 8 組不同內容。#60 完整涵蓋 #59、#57、#54 的文章和媒體。與本分支相比多 5 篇且無既有文章改寫或刪除。#60 有相同的 95 份閱讀版可套用。建議先審 [#60](https://github.com/ting07081010-ui/broadcast-bridge/pull/60) 新增文章，逐組核對警告後再整理舊 PR。本次沒有關閉或合併同步 PR。未取得近期完整排程紀錄，快照日期無法判斷排程是否中斷。

## 本機重跑

使用 Node 24。從根目錄執行，完整比對需要本機有相應 Git 物件。

```sh
npm ci
node --test src/lib/blog/blog.test.ts src/lib/enian/feed.test.ts src/lib/blog/contamination.test.ts src/lib/analytics/analytics.test.ts
npx tsc --noEmit
npm run lint
npm run build
node docs/midnight/s6/verify-posts.mjs
git fetch --no-tags origin 'refs/heads/sync/blog-*:refs/remotes/origin/sync/blog-*'
node docs/midnight/s6/compare.mjs > /tmp/compared.tsv
diff -u docs/midnight/s6/compared.tsv /tmp/compared.tsv
git show c008954:src/content/blog/snapshot.json > /tmp/candidate60.json
node scripts/check-blog-health.ts /tmp/candidate60.json
node docs/midnight/s6/verify-posts.mjs /tmp/candidate60.json
npm run dev -- --host 127.0.0.1
```

另開終端設定 BASE_URL 為本機 Vite 網址，執行 `node docs/midnight/s6/verify-posts.mjs --ssr`。只在本機進行此大量檢查。參照 [Sprint 2](../s2/README.md) 準備 Chromium、playwright-core 及 axe-core，在測試目錄執行 [reader.mjs](reader.mjs)、[跨頁流程](../s5/check.mjs) 及 [SEO](../s5/seo.mjs)。播放測試需要公開 RSS 和音訊連線。

回退本輪閱讀版及目錄可單獨 revert 此功能提交，保留合併修正與 npm 鎖檔修正。若要放棄整體設計，維持 PR 不合併即可。

## 本機驗收結果

- Node 24 測試 84 項通過，TypeScript 通過，ESLint 0 錯誤、8 項既有 Fast Refresh 警告。正式建置通過，仍有相依模組及 Wrangler 入口提示。
- 原快照及 #60 離線比對皆套用 95 篇。本機逐一請求原快照的 95 個閱讀版，檢查 HTTP 200、noindex、估讀時間、編輯提示及 HTML 和序列化資料中的製作標記。12 個路徑分享資訊通過，sitemap 有 202 個文章網址。
- Chromium 檢查 320、360、390、430、768、1024、1440、1920 px 的展開目錄、觸控高度及錨點。另測鍵盤展開、段落跳轉和返回目錄。[紙感](paper.jpg) 與 [夜讀](night.jpg) 的 axe 抽查沒有回報 WCAG 2.0／2.1 A、AA 違規。
- 舊版回歸測試重跑通過。手機收藏、重載及續讀落點皆為 42%，真實 SoundOn 音訊回傳 206，播放中換頁與前後 15 秒操作成功。自動化抽查未涵蓋實機及真人輔具。
