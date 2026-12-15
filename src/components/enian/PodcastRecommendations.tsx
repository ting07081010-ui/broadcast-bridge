import { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, ChevronRight, Headphones } from "lucide-react";
import TopNav from "./TopNav";
import { Eyebrow, FooterBar, SectionHeader } from "./primitives";
import { BTN_PRIMARY, BTN_SECONDARY, CONTAINER, SECTION_Y } from "@/lib/enian/ui";
import { cn } from "@/lib/utils";

const CATEGORIES = ["全部", "科技與商業", "家庭與教養", "信仰與生活", "社會與對談"];
const apple = (id: string) => "https://podcasts.apple.com/tw/podcast/id" + id;
const RECOMMENDATIONS = [
  {
    name: "曼報",
    category: "科技與商業",
    why: "Manny Li 從科技趨勢與新創故事談商業思維，也分享生活中的觀察。",
    bestFor: "想知道一項新技術如何變成一門生意的人",
    url: "https://manny-li.com/",
  },
  {
    name: "科技島讀",
    category: "科技與商業",
    why: "從台灣的角度讀國際科技新聞，追問企業策略與社會變化的關係。",
    bestFor: "想回顧科技產業重要轉折的人",
    url: apple("1264391007"),
  },
  {
    name: "星箭廣播",
    category: "科技與商業",
    why: "三創育成基金會編輯部製作，從科技產品聊到創業團隊的實際經驗。",
    bestFor: "對產品開發與新創工作感到好奇的人",
    url: "https://blog.starrocket.io/posts/introducing-star-rocket-podcast/",
  },
  {
    name: "親子天下 Podcast",
    category: "家庭與教養",
    why: "從孩子的成長、學習到親子共讀，把家庭和教室裡的問題放在一起談。",
    bestFor: "想和孩子一起培養閱讀習慣的家長",
    url: apple("1502958418"),
  },
  {
    name: "媽媽寶寶",
    category: "家庭與教養",
    why: "從懷孕、生產聊到育兒，也談孩子和手足、同伴怎麼相處。",
    bestFor: "準備迎接新生兒或正在照顧幼兒的家庭",
    url: apple("1525526388"),
  },
  {
    name: "空中崇拜",
    category: "信仰與生活",
    why: "台北信友堂提供主日崇拜錄音，由良友電台剪接製作。",
    bestFor: "想在家中收聽主日信息的人",
    url: apple("1526089007"),
  },
  {
    name: "百靈果 News",
    category: "社會與對談",
    why: "以對談方式聊國際新聞，也邀請不同背景的來賓分享經歷。",
    bestFor: "想從訪談認識新聞當事人與不同觀點的人",
    url: apple("1106847606"),
  },
  {
    name: "台灣通勤第一品牌",
    category: "社會與對談",
    why: "從台灣日常小事出發，聽朋友在閒聊中交換觀察、互相吐槽。",
    bestFor: "通勤時想聽輕鬆聊天的人",
    url: apple("1510554676"),
  },
];

export default function PodcastRecommendations() {
  const [activeCategory, setActiveCategory] = useState("全部");
  const filtered = useMemo(
    () =>
      activeCategory === "全部"
        ? RECOMMENDATIONS
        : RECOMMENDATIONS.filter((r) => r.category === activeCategory),
    [activeCategory],
  );

  return (
    <>
      <TopNav />
      <main id="main" className="min-h-screen bg-background text-foreground">
        <section id="top" className="border-b border-border">
          <div className={cn(CONTAINER, "pb-12 pt-8 sm:pb-16 sm:pt-12")}>
            <nav aria-label="麵包屑" className="mb-8 text-sm text-muted-foreground">
              <ol className="flex items-center gap-1.5">
                <li>
                  <Link to="/" className="transition-colors duration-200 hover:text-foreground">
                    首頁
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="h-3.5 w-3.5" />
                </li>
                <li aria-current="page" className="text-foreground">
                  Podcast 推薦
                </li>
              </ol>
            </nav>

            <Eyebrow>中文 Podcast 推薦</Eyebrow>
            <h1 className="text-3xl font-semibold sm:text-[40px]">下一集，想聽什麼？</h1>
            <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
              沿著《E 人 I
              碎念》常聊的四個主題找節目。內容依官網或平台簡介整理，「適合」提供選聽建議。
              <br />
              資料核對日 <time dateTime="2026-12-15">2026 年 12 月 15 日</time>
            </p>
          </div>
        </section>

        <section className="border-b border-border">
          <div className={cn(CONTAINER, "py-10 sm:py-14")}>
            <div className="flex flex-wrap gap-2" role="group" aria-label="推薦分類">
              {CATEGORIES.map((cat) => {
                const active = cat === activeCategory;
                return (
                  <button
                    key={cat}
                    type="button"

                    aria-pressed={active}
                    onClick={() => setActiveCategory(cat)}
                    className={cn(
                      "min-h-11 shrink-0 rounded-lg px-4 text-sm font-medium transition-colors duration-200",
                      active
                        ? "bg-foreground text-background"
                        : "border border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground",
                    )}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {filtered.map((rec) => (
                <article
                  key={rec.name}
                  className="flex flex-col rounded-xl border border-border bg-surface p-5 sm:p-6"
                >
                  <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                    <span aria-hidden="true" className="h-2 w-2 rounded-[2px] bg-current" />
                    {rec.category}
                  </p>
                  <h2 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-foreground">
                    {rec.name}
                  </h2>

                  <p className="mt-4 flex-1 text-[15px] leading-relaxed text-muted-foreground">
                    {rec.why}
                  </p>
                  <div className="mt-5 border-t border-border pt-4">
                    <p className="text-[13px] font-medium text-muted-foreground">適合</p>
                    <p className="mt-1 text-sm leading-relaxed text-foreground">{rec.bestFor}</p>
                  </div>
                  <a
                    href={rec.url}
                    aria-label={
                      (rec.url.includes("podcasts.apple.com") ? "Apple Podcasts" : "官方介紹") +
                      " · " +
                      rec.name +
                      "（開新視窗）"
                    }
                    target="_blank"
                    rel="noreferrer"
                    data-event="click_podcast_rec"
                    data-podcast={rec.name}
                    className={cn(BTN_SECONDARY, "mt-5 min-h-11 text-sm")}
                  >
                    {rec.url.includes("podcasts.apple.com") ? "Apple Podcasts" : "官方介紹"}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-border bg-surface">
          <div className={cn(CONTAINER, SECTION_Y)}>
            <SectionHeader
              eyebrow="E 人 I 碎念"
              title="找到喜歡的節目後，也歡迎回來這裡。"
              lead="《E 人 I 碎念》每週更新一集，用白話又有梗的方式聊科技、資安、家庭、信仰與社會觀察。如果你從這份推薦清單找到共鳴，這裡大概也會是你的頻率。"
            />
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/" hash="tune-in" data-event="click_cta_rec_page" className={BTN_PRIMARY}>
                <Headphones className="h-4 w-4" aria-hidden="true" />
                訂閱 E 人 I 碎念
              </Link>
              <Link to="/" className={BTN_SECONDARY}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                回到首頁
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-background">
        <FooterBar>
          <Link to="/" className="transition-colors duration-200 hover:text-foreground">
            回到首頁
          </Link>
        </FooterBar>
      </footer>
    </>
  );
}
