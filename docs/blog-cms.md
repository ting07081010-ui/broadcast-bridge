# 每日碎念（/blog）內容發布說明

> 狀態（2026-12-17）：排程已對真實 Notion 資料庫執行；內容 PR 仍需人工審核後合併，正式站才會更新。
> 規劃來源：Notion「emting.life 每日部落格｜頁面規劃與美感規格（2026-10-05）」。

## 內容怎麼進到網站

```
Notion 寫作／人工審核
  → scripts/sync-blog.ts（唯讀擷取 Published 文章、下載圖片）
  → src/content/blog/snapshot.json ＋ public/blog/media/*
  → build 時打包進伺服器端；請求時再過一次發布閘門
```

- Notion 是唯一的寫作來源。`snapshot.json` 是產生出來的快照，不要手改。
- 快照只存在伺服器端 bundle，不會進瀏覽器下載的 JS。
- 發布閘門（`src/lib/blog/posts.ts` 的 `isPublic`）：Published、已到 PublishedAt、未封存、校驗通過，四項都成立才公開。排程未到的文章在時間到之前回 404。

## 同步指令

```bash
NOTION_TOKEN=... NOTION_BLOG_DATABASE_ID=... node scripts/sync-blog.ts
```

- 需要 Node 22.18 以上（直接執行 TypeScript）。
- 權杖只放環境變數；不要寫進 `.env` 以外的檔案，也不要用 `VITE_` 開頭（會被打包進前端）。
- 仍在 Notion 的既有文章會預留原網址；若舊快照已有重複網址，整批同步會停止以避免資料不一致。
- 任何網路或權限錯誤都會整批中止，既有快照不變。 Notion 分頁回應格式不完整或游標重複時也會中止，避免寫入截斷的快照。 Notion 請求每次最多等待 15 秒；限流、伺服器錯誤和網路失敗最多重試至共 3 次。
- 圖片下載（含讀取內容）最多等待 15 秒；網路錯誤或逾時會中止整批並保留原快照。圖片若回傳 HTTP 錯誤、格式不支援或尺寸無法讀取，會標記該篇並列出區塊 ID；來源網址不會寫入錯誤訊息。
- 同步會印出污染命中總數及逐篇 JSON 報告（`slug`、`path`、`contaminated`、`reasons`）。強特徵另印成 `提醒【污染】`，沿用既有 workflow 的 Editorial review 區塊帶進同步 PR。污染提醒本身不影響同步退出碼。
- 單篇含未支援內容時只阻擋那一篇，並印出標題、頁面 ID 與 block ID；結束碼為 2。成功轉換的文章仍寫進快照。
- 新快照與現有同步 PR 的文章和圖片完全相同時，不重複建立 PR；不同內容仍另開 PR，既有審核分支不會被改寫。
- 排程同步若結束碼為 2，仍會為已轉換的內容開 PR，並在內文列出被阻擋的文章；工作最後標成失敗，讓阻擋維持可見。結束碼 1（整批失敗）不開 PR，也不覆寫快照。

## GitHub Actions 驗證與發布權杖

- 內容快照產生後，同步工作會先安裝依賴並執行單元測試、TypeScript、ESLint 與正式 build；任何一步失敗就不會建立內容 PR。
- 建議在 repo secrets 設定 `SYNC_PR_TOKEN`，使用只授權此 repo 的 fine-grained personal access token，權限為 Contents: Read and write、Pull requests: Read and write。這會讓內容 PR 由受信任帳號建立，避免 `github-actions[bot]` 建立的 PR 讓 Verify CI 停在 `action_required`。
- 未設定 `SYNC_PR_TOKEN` 時同步仍會運作並回到 `github.token`，但內容 PR 的 GitHub Actions CI 可能需要人工批准才會開始；這是 GitHub 對 bot PR 的安全限制，不是 Notion 同步失敗。
- 無論使用哪種 token，內容 PR 都必須由人工審核後合併；同步工作不自動發布。

## 污染判定與索引

`src/lib/blog/contamination.ts` 由同步、單篇頁、sitemap 與 `/blog` 結構化資料共用。標題、摘要或正文命中以下任一強特徵即標記：

- `FINAL_CONTENT_BUNDLE`、`[web:數字]` 或 `[file:數字]`。
- `【草稿待查核】`、`編輯與搬運紀錄（非正文）`、`【待大E補`、`【內部註記】`。
- `VIDEO_SCRIPTS.md`、`THREADS_SERIES.md`、`BLOG_MASTER.md`、`IG_CAROUSEL_PLAN.md` 等程式列明的製作檔名。
- 同段有「縮圖」或 Thumbnail 及 Variant A／B／C、獨立的「發布計畫」標題，或 Image Prompt／Midjourney Prompt。

`draft-` 開頭的 slug 只列為輔助訊號。單獨的 prompt 或 hashtag 不觸發。命中的公開文章保留原始快照、HTTP 200、封存搜尋及單獨週索引。已核對區塊範圍的文章會呈現[閱讀版](midnight/s6/README.md)，原文區塊變動時舊設定失效，需重查製作附錄。午夜廣播室分支的首頁、專欄及相關推薦會略過命中的文章，單篇頁加上 `noindex, nofollow`，並自 sitemap 的文章網址及 `/blog` 的最新文章 ItemList 排除。可依同步 PR 警示回到 Notion 修正文案。修正後若已無強特徵，快照更新後就會恢復索引。

## Notion 資料庫欄位

| 欄位        | 型別           | 說明                                       |
| ----------- | -------------- | ------------------------------------------ |
| Title       | title          | 公開標題，純文字，不要埋換行               |
| Slug        | text           | 小寫英數與連字號；首次發布後網址凍結       |
| Topic       | select         | 身體／心情／靈命／家庭／事業／社會         |
| Status      | status         | Draft／Review／Published                   |
| PublishedAt | date（含時間） | 對外發布時間；網址日期取首次發布的台北日期 |
| Excerpt     | text           | 導讀；留空時用正文第一段                   |
| EpisodeURL  | url            | 相關集數連結；人工確認有關聯才填           |

## 指定公開正文

在 Notion 文章頁最外層新增一個摺疊區塊，標題只填 `【公開正文】`，將要發布的所有正文放在該區塊內。同步時只處理這個區塊內的內容與圖片；同層其他區塊視為製作資料，不會進入新快照。每頁只能有一個標記，標記不得為空；誤用一般段落作為標記時會阻擋同步。

未設定標記的既有文章維持原有整頁同步行為。要移除已公開的製作資料，仍須為該篇設定標記、重新同步並審核合併內容 PR。

## 正文支援的區塊

段落、H2／H3、粗體／斜體／行內程式碼、連結、項目與編號清單（可巢狀；同一項目底下可混用項目清單與編號清單，也可依序放段落、引文與程式碼）、引文、callout、圖片、表格、程式碼、分隔線、待辦事項（以勾選符號保留狀態）。toggle 與分欄會展開成一般內容。頁面、人員與其他行內 mention 會轉成顯示名稱的純文字，不另建 Notion 連結。

寫作慣例（由轉換層解讀，待主持人確認）：

- **引文來源**：在引文最後一行寫 `——來源`。
- **經文**：用 📖 圖示的 callout，最後一行寫 `——書卷 章:節（版本）`。缺出處會阻擋發布，經文內容不會被改寫。
- 內文若用了 H1，會整體降一級並在同步時提醒。

不支援、會阻擋該篇的內容：子頁面、資料庫、embed、Notion 內部連結。清單項目底下可保留巢狀清單、段落、引文、程式碼、分隔線、標題（轉成粗體段落）與公式（保留原始表示式）。圖片、callout 等尚未支援的清單子區塊仍阻擋該篇。

## 網址

| 路徑                              | 用途                                                                                                             |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `/blog`                           | 首頁：精選、本週、六主題入口、列表                                                                               |
| `/blog/posts/[yyyy-mm-dd]-[slug]` | 單篇（紙感預設，可切夜讀）                                                                                       |
| `/blog/topic/[topic]`             | 六主題：body／mood／spirit／family／work／society，其他一律 404                                                  |
| `/blog/archive`                   | 封存，依年月分組；可用 `?topic=` 篩選主題、`?q=` 搜尋標題與摘要，`?month=` 篩選年月，`?page=` 翻頁（每頁 20 篇） |
| `/blog/week/[YYYY-Www]`           | 週索引（ISO 週）；格式錯誤、不存在或未來的週回 404                                                               |

沒有真實文章的主題頁、週索引與封存頁會標 `noindex`，也不會進 sitemap。

## 測試稿（fixtures）

`src/content/blog/fixtures/` 是打磨版面用的虛構內容，只在 `npm run dev` 時載入。
正式 build 不含測試稿，也不會出現在 sitemap。請勿從其他檔案靜態 import。

## 測試

```bash
node --test src/lib/blog/blog.test.ts src/lib/enian/feed.test.ts src/lib/blog/contamination.test.ts src/lib/analytics/analytics.test.ts
```

## PostHog 追蹤設定

在 Cloudflare Workers Builds 的 **Settings → Build → Build variables and secrets** 設定建置期變數，再重新建置。Vite 會把 `VITE_` 變數放進瀏覽器 bundle，只能填瀏覽器端可公開的資料。

- `VITE_POSTHOG_KEY` 填 PostHog 的 Project API key。空值時瀏覽器不載入 SDK 或發追蹤請求。
- `VITE_POSTHOG_HOST` 填事件接收網址。預設為 `https://us.i.posthog.com`，其他地區或自架站填相應網址。
- 啟用後，瀏覽器會延後載入由 `posthog-js` npm 套件打包的 SDK，並停用 SDK 的外部指令碼載入。SDK 載入失敗時，網站仍可閱讀與切換頁面。
- 追蹤初次載入和路徑切換的 `$pageview`、影音平台連結的 `platform_clicked`，以及在同一次閱讀停留達 30 秒且正文捲動達 50% 的 `article_engaged`。首次帶有 `utm_*` 的入口參數會在同一個瀏覽器保留。
- 內部人員從帶 `?_int=1` 的網址進站。該瀏覽器的事件會帶 `is_internal: true`，在 PostHog 報表設定事件屬性篩選，排除 `is_internal = true`。也可等 SDK 初始化後，在瀏覽器 console 呼叫 `window.posthog.setInternalOrTestUser()`，再使用 PostHog 的內部與測試使用者篩選。

參考 [Cloudflare Workers Builds 設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)及 [PostHog JavaScript Web SDK](https://posthog.com/docs/libraries/js)。

## 2026-11-27 同步阻擋排查

- 結束碼 2 是單篇內容保護機制，不代表 Notion API 斷線。排程仍維持失敗訊號，避免誤報全部發布成功。
- 區塊與行內公式保留原始 LaTeX 表示式，以現有純文字程式碼樣式呈現，不執行公式、不插入 HTML；缺失或空公式仍阻擋。清單內標題轉為粗體段落並保留子內容、順序，不加入全頁目錄。
- 無來源網址的圖片仍阻擋該篇；編輯者應開啟對應 Notion 頁面及 block ID，補上可用圖片，或確認該區塊確為空白佔位後移除。不能自動略過不完整圖片或改寫正文。
- 依同步日誌人工審核警示與待發布 PR；確認快照、原文及媒體完整後才合併，不直接手改快照或清除既有同步 PR。
