# E 人 I 碎念｜Midnight Radio

大 E 在大學教資訊，節目談科技、家庭與信仰。訪客應能直接收聽一集，或從首頁進入一篇完整文章。

## 首頁方向

本分支先採 A。B、C 是供比較的桌面樣稿，沒有提供訪客切換。三張以相同 EP44 測試資料排版。

| A 午夜廣播室 | B 每日生活誌 | C 數位訊號 |
|---|---|---|
| ![暖光攝影](docs/midnight/A.jpg) | ![紙白分欄](docs/midnight/B.jpg) | ![冷色科技](docs/midnight/C.jpg) |

[改版前桌面](docs/midnight/before.jpg) · [改版前手機](docs/midnight/before-mobile.jpg) · [新版手機](docs/midnight/mobile.jpg)

## 編輯規則

- 聲音區用深色背景、暖琥珀主操作和一張全幅照片。手機先檢查中文斷行與人物或麥克風遮擋。
- 文字區使用紙白底、深墨字。一篇主文最多搭配三篇近期文章。沿用 Blog 公開條件，不曝光測試稿。
- 最新單集只在首屏出現一次。其他集數保留完整標題連結。精選內容需要編輯理由，不能把最新三集直接當作精選。
- 92.1 是虛擬頻率，刻度只供裝飾。錄播不標為直播。音訊由訪客啟動，失敗時提供平台連結。
- 標題使用系統宋體，內文使用站內黑體，集數與日期採等寬。首頁標題桌面 44–76px，手機 36–46px。正文手機 16px。
- 全站樣式沿用 src/styles.css。首頁局部規則集中在 src/components/enian/studio.css，暖琥珀 #E6A15C、紙白 #F4EFE6、深墨 #241E18。文章閱讀模式保留 src/blog.css。

## 素材

public/studio.webp 是本次以 AI 生成的無人物錄音室情境圖，轉為 WebP。未宣稱為主持人的實際錄音室。原有 enian-avatar.jpg 繼續作為節目封面。替換人物照前確認來源與使用範圍，保留左側文字留白。

## 驗收

依 .github/workflows/ci.yml 執行 Node 24 測試、型別、Lint 與 build。使用 npm run dev 開首頁，測試 360、390、430、768、1024、1440、1920px。比對 H1 換行、頁面溢出、選單收合、節目表、文章連結、RSS 失效、音訊播放與中斷。檢查無自動播放及鍵盤焦點。正式發布前另以 iOS Safari、Android Chrome 驗證 SoundOn 真實串流。

回滾可撤銷本次單一提交。無資料庫或 CMS 遷移。

## Sprint 1.1｜方案 A

[桌面](docs/midnight/s1.1/studio1440.webp) · [手機](docs/midnight/s1.1/studio390.webp) · [節目單](docs/midnight/s1.1/schedule390.webp) · [主持人](docs/midnight/s1.1/host1440.webp) · [驗收紀錄](docs/midnight/s1.1/README.md)

- mark.svg 以 E 的橫筆銜接訊號柱，用於導覽、頁籤與主持人黑膠唱片。主持人區採第一人稱文案，待本人確認。
- studio-860.webp 為原錄音室圖的較小版本。channels.webp 為 AI 原創六格情境圖，採三欄兩列，依週一至週六排列。新增頻道時需同步調整 SCHEDULE 與圖片位置。
- 播放進度由音訊時間控制，刻度高度為裝飾動畫。開啟減少動態效果時停止動畫。僅按下播放後載入音訊。自 Sprint 2 起，站內換頁保留播放器。
- 單集與影片各自快取有效的公開資料。每個執行個體保留五分鐘，更新失敗可使用未滿一天的舊資料，並顯示暫存標記。冷啟動沒有舊資料時提供平台連結，沒有影片時隱藏影片區。

## Sprint 2｜收聽與閱讀

[單集庫](docs/midnight/s2/archive.webp) · [單集介紹](docs/midnight/s2/detail.webp) · [邊聽邊讀](docs/midnight/s2/reading.webp) · [重跑與驗收](docs/midnight/s2/README.md)

- 首頁保留暖光錄音室。單集庫用琥珀色播放鍵、等寬集號和細分隔線，長標題可換行。單集頁保留原作者分段，省去重複的社群頁尾。文章維持既有閱讀配色。
- 同一分頁只有一個音訊來源。首頁的同集播放鍵進入視窗時收起底欄，離開視窗或播放其他集時顯示。行動版將進度條獨立放在第二行，底部預留安全區。
- 以 RSS GUID 識別單集，集號只供查找。主題由標題與關鍵字比對，可同屬數個主題。沒有符合的主題時只連回文章首頁。
- 收藏、稍後收聽與進度存在目前瀏覽器。重整後由訪客主動續播。此版不增加帳號、資料庫或 CMS 欄位。
