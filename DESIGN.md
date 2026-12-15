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

## Sprint 3｜讓新聽眾選第一集

[桌機選集](docs/midnight/s3/picks1440.webp) · [手機選集](docs/midnight/s3/picks390.webp) · [章節導聽](docs/midnight/s3/guide1440.webp) · [設計與驗收](docs/midnight/s3/README.md)

- 首頁保留暖光攝影，檯燈光暈只在進場時變化一次。啟用減少動態效果時停用。首屏下方放六張版畫，訪客切換封面時可先讀導聽，按播放才切換音訊。原每週節目單保留在文章區之後。
- 六張 AI 原創情境版畫沿用文章主題。身體用登山步道，心情用月下紙船，靈命用教堂窗光，家庭用燈火，事業用書桌，社會用台北天際線。首頁與篩選使用 256px 縮圖，單集頁使用 508px 圖並加上集號。各集共享主題圖。
- 新聽眾推薦依 RSS GUID 與編輯理由選擇，未經主持人確認的選集不掛名「主持人精選」。請在 src/lib/enian/editions.ts 維護。單集離開 RSS 或成為最新集時不重複選入。
- 首頁移除 Sprint 1.1 的裝飾波形。已分析的單集使用音訊能量資料，未分析的使用一般進度條。章節依音訊整理，沒有時間資料就不顯示。

## Sprint 4｜把選聽和選讀放在一起

[每日碎念](docs/midnight/s4/journal.webp) · [心情專欄](docs/midnight/s4/column.webp) · [主持人手記](docs/midnight/s4/home-host.webp) · [驗收與重跑](docs/midnight/s4/README.md)

- 首頁從最新一集、入門選聽接到一篇主文與三篇近作，再回到單集清單。主持人區用夜景、課堂提問和錄音桌串起作者與節目。插畫是 AI 情境創作，第一人稱手記為文案提案。
- 每日碎念以紙白、細雙線和明體刊頭呈現。專欄沿用六張主題版畫，文字按「導讀、選讀與選聽、近期文章」排列。首訪顯示紙感，選擇夜讀後整個文章區沿用，偏好儲存在此瀏覽器。
- 專欄選讀由 src/lib/blog/editorial.ts 綁定公開文章，選聽由 src/lib/enian/editions.ts 綁定 RSS 單集。兩者透過主題相連。作者指定的單集優先於同主題選聽。連線失敗仍可看文章、進入主題單集庫或重試。

## Sprint 5｜品牌與我的閱讀

[新版首屏](docs/midnight/s5/studio5.webp) · [手機導覽](docs/midnight/s5/menu.webp) · [我的閱讀](docs/midnight/s5/shelf.webp) · [驗收及重跑](docs/midnight/s5/README.md)

- 品牌標記沿用杏色底，弧線、音量柱和錄音指示燈組成 E 字。大標、刊頭及專欄統一使用系統明體，操作介面採黑體，時間與集號使用等寬字。沒有新增外部字型請求。
- 手機選單提供我的閱讀入口。在頁首可直接挑一集或讀文章。節目單列出六種話題，沿用主線每週更新一集的說法，不指定每天播什麼。
- 首頁首次讀取 RSS 以 2.2 秒為限，無可用快取才在瀏覽器啟動後重試一次。YouTube 與閱讀清單索引分開載入，不讓影片和個人清單拖慢首頁。
- [首頁分享卡](public/share/studio.jpg) 與 [每日碎念分享卡](public/share/journal.jpg) 搭配六張主題卡，使用現有錄音室及版畫。內頁保留作者首圖作為優先選擇。

## Sprint 7｜首頁章節導聽

[桌面](docs/midnight/s7/studio7.webp) · [手機](docs/midnight/s7/phone7.webp) · [驗收與回退](docs/midnight/s7/README.md)

- 保留 92.1 的虛擬頻率與固定指針。播放指示燈跟隨媒體狀態，避免把錄播誤認成直播。減少動態效果時停用數字亮起的動畫。
- 單集與首頁共用章節資料與選取邏輯。桌面置中、手機由下方展開。沒有符合音檔版本的章節時隱藏入口。開啟目錄不播放，明確選取章節才跳轉播放。
