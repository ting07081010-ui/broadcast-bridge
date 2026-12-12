import Studio from "./Studio";
import Journal from "./Journal";
import type { PostSummary } from "@/lib/blog/types";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import {
  PODCAST,
  PLATFORMS,
  SCHEDULE,
  SOCIAL_LINKS,
  type PlatformKey,
} from "@/lib/enian/constants";
import type { Episode } from "@/lib/enian/episodes.functions";
import type { YouTubeVideo } from "@/lib/enian/youtube.functions";
import { dedupeVideos, stripHashtags } from "@/lib/enian/videos";
import {
  BTN_SECONDARY,
  CONTAINER,
  SCROLL_ROW,
  SCROLL_ROW_ITEM,
  SECTION_Y,
  TEXT_LINK,
} from "@/lib/enian/ui";
import { cn } from "@/lib/utils";
import TopNav from "./TopNav";
import { Eyebrow, FooterBar, PlatformIcon, SectionHeader } from "./primitives";
import Faq from "./Faq";
import Contact from "./Contact";

function formatDate(input: string): string {
  if (!input) return "";
  const d = new Date(input);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

function formatDuration(sec?: number): string {
  if (!sec) return "";
  const m = Math.round(sec / 60);
  return `${m} 分鐘`;
}

function Schedule() {
  return (
    <section id="schedule" className="border-b border-border">
      <div className={cn(CONTAINER, SECTION_Y)}>
        <SectionHeader
          eyebrow="節目單"
          title="每週節目頻道"
          lead="點開節目名稱，看看每天聊什麼。"
        />
        {/* 單一外框＋髮線分隔的節目表，取代六張獨立卡片 */}
        <ol className="mt-8 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {SCHEDULE.map((s) => (
            <li key={s.day} className="bg-background p-5">
              <details>
                <summary className="cursor-pointer min-h-11 py-2">
                  <span className="mr-4 shrink-0 text-sm font-semibold text-accent">{s.day}</span>
                  <strong>{s.unit}</strong>
                </summary>
                <p className="mt-1 text-sm text-muted-foreground">{s.topic}</p>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Episodes({ episodes }: { episodes: Episode[] }) {
  if (!episodes.length)
    return (
      <div id="latest-episodes" className="text-center py-5">
        <a className={TEXT_LINK} href="#tune-in">
          到收聽平台查看所有集數 ↗
        </a>
      </div>
    );
  return (
    <section id="latest-episodes" className="border-b border-border bg-surface">
      <div className={cn(CONTAINER, SECTION_Y)}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHeader eyebrow="集數" title="更多集數" />
        </div>

        {/* 重列表、輕卡片：左 EP＋日期，中標題，右時長／箭頭 */}
        <ol className="mt-8 divide-y divide-border border-y border-border">
          {episodes.map((ep) => {
            const isExternal = ep.link?.startsWith("http");
            const duration = formatDuration(ep.durationSec);
            return (
              <li key={ep.id}>
                <a
                  href={isExternal ? ep.link : "#tune-in"}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noreferrer" : undefined}
                  data-event="click_episode_card"
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 py-4 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:gap-x-6 sm:py-5"
                >
                  <span className="col-span-2 flex items-center gap-3 text-[13px] tabular-nums text-muted-foreground sm:col-span-1">
                    {ep.episodeNumber && (
                      <span className="font-semibold text-accent">
                        EP{String(ep.episodeNumber).padStart(3, "0")}
                      </span>
                    )}
                    {ep.pubDate && <span>{formatDate(ep.pubDate)}</span>}
                    {duration && <span className="sm:hidden">{duration}</span>}
                  </span>
                  <h3 className="line-clamp-2 text-base font-medium leading-snug text-foreground transition-colors duration-200 group-hover:text-accent sm:text-[17px]">
                    {ep.title}
                  </h3>
                  <span className="flex items-center gap-4 text-[13px] tabular-nums text-muted-foreground">
                    {duration && <span className="hidden sm:inline">{duration}</span>}
                    <ArrowUpRight
                      className="h-4 w-4 transition-colors duration-200 group-hover:text-accent"
                      aria-hidden="true"
                    />
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

// ─────────── ABOUT HOST ───────────
function AboutHost() {
  return (
    <section id="about-host" className="border-b border-border">
      <div
        className={cn(
          CONTAINER,
          SECTION_Y,
          "grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-14",
        )}
      >
        <div id="who-for" className="studio-sign" aria-hidden="true">
          大 E<span>EMMANUEL</span>
        </div>
        <div className="max-w-2xl">
          <Eyebrow>主持人</Eyebrow>
          <h2 className="text-[26px] font-semibold leading-[1.25] tracking-tight text-foreground sm:text-[32px]">
            有點宅，很愛講，也認真生活。
          </h2>
          <p className="mt-2 text-lg font-medium text-foreground">{PODCAST.hostName}</p>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-[17px]">
            雖然外表看起來有點宅宅的，但內心充滿了 E
            人能量。喜歡碎碎念，是因為腦袋運轉太快——如果不說出來會過熱。「I 碎念」是為了釋放 E
            能量。日常涉獵資安、AI、家庭、信仰與社會時事，把生活中的小事拆成值得思考的大事。
          </p>
        </div>
      </div>
    </section>
  );
}

// ─────────── TUNE IN ───────────
const LISTENING_PLATFORMS: PlatformKey[] = ["spotify", "apple", "youtube"];

// 每個平台一句適合情境
const PLATFORM_NOTES: Partial<Record<PlatformKey, string>> = {
  spotify: "通勤最順手",
  apple: "Apple 生態最省事",
  youtube: "想看影片就選這個",
};

function TuneIn() {
  const listeningPlatforms = PLATFORMS.filter((p) => LISTENING_PLATFORMS.includes(p.key));

  return (
    <section id="tune-in" className="border-b border-border bg-surface">
      <div
        className={cn(
          CONTAINER,
          SECTION_Y,
          "grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16",
        )}
      >
        <SectionHeader eyebrow="訂閱" title="在你常用的平台訂閱" />

        <ul className="grid gap-3">
          {listeningPlatforms.map((p) => {
            const isExternal = p.url.startsWith("http");
            return (
              <li key={p.key}>
                <a
                  href={p.url}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noreferrer" : undefined}
                  data-event="click_platform"
                  data-platform={p.key}
                  aria-label={`${p.description}（${p.name}）`}
                  className="group flex items-center gap-4 rounded-xl border border-border bg-background p-4 transition-colors duration-200 hover:border-accent sm:p-5"
                >
                  <PlatformIcon platform={p.key} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold leading-snug text-foreground">
                      {p.name}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">
                      {PLATFORM_NOTES[p.key] ?? p.description}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="h-5 w-5 shrink-0 text-muted-foreground transition-colors duration-200 group-hover:text-accent"
                    aria-hidden="true"
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ─────────── FOOTER（含廣播基地＋社群）───────────
function Footer() {
  return (
    <footer className="bg-background text-foreground">
      <div className={cn(CONTAINER, "grid gap-12 py-14 lg:grid-cols-2 lg:gap-16 lg:py-16")}>
        <div id="mission">
          <Eyebrow> E 人 I 碎念 </Eyebrow>
          <p className="text-2xl">世界很吵，我們慢慢聊。</p>
          <a href="#top" className={cn(TEXT_LINK, "mt-5")}>
            回到頁首 <ArrowRight size={16} />
          </a>
        </div>
        <div id="social">
          <Eyebrow>社群</Eyebrow>
          <p className="text-xl font-semibold leading-snug tracking-tight">
            想看幕後與碎念，再追社群。
          </p>
          <ul className="mt-4 grid gap-x-8 border-t border-border sm:grid-cols-2">
            {SOCIAL_LINKS.map((s) => (
              <li key={s.key} className="border-b border-border">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  data-event="click_social"
                  data-platform={s.key}
                  aria-label={`在 ${s.name} 追蹤 ${s.handle}`}
                  className="group flex items-center gap-3 py-3"
                >
                  <PlatformIcon platform={s.key} className="h-9 w-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium leading-snug">{s.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {s.handle}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-colors duration-200 group-hover:text-accent"
                    aria-hidden="true"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <FooterBar>
        <div className="flex items-center gap-6">
          <Link
            to="/podcast-recommendations"
            data-event="click_footer_recommendations"
            className="transition-colors duration-200 hover:text-foreground"
          >
            Podcast 推薦
          </Link>
          <Link
            to="/blog"
            data-event="click_footer_blog"
            className="transition-colors duration-200 hover:text-foreground"
          >
            每日碎念
          </Link>
        </div>
      </FooterBar>
    </footer>
  );
}

// ─────────── YOUTUBE LATEST ───────────
function YouTubeLatest({ videos }: { videos: YouTubeVideo[] }) {
  // 同一集的雙影片只留一支，最多 3 支
  const picks = dedupeVideos(videos ?? [], 3);
  if (picks.length === 0) return null;
  const channelUrl = PLATFORMS.find((p) => p.key === "youtube")?.url ?? "#";
  return (
    <section id="youtube" className="border-b border-border">
      <div className={cn(CONTAINER, SECTION_Y)}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <SectionHeader
            eyebrow="影片版"
            title="YouTube 最新影片"
            lead="想看影片版？最新幾集都在這。"
          />
          <a
            href={channelUrl}
            target="_blank"
            rel="noreferrer"
            data-event="click_youtube_channel"
            className={BTN_SECONDARY}
          >
            前往 YouTube 頻道 <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <ul className={cn(SCROLL_ROW, "mt-8")}>
          {picks.map((v) => {
            const title = stripHashtags(v.title);
            return (
              <li key={v.id} className={SCROLL_ROW_ITEM}>
                <a
                  href={v.url}
                  target="_blank"
                  rel="noreferrer"
                  data-event="click_youtube_video"
                  data-video-id={v.id}
                  className="group block"
                >
                  <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-surface-2">
                    <img
                      src={v.thumbnail}
                      alt={title}
                      width={480}
                      height={360}
                      sizes="(min-width: 768px) 360px, 80vw"
                      loading="lazy"
                      decoding="async"
                      fetchPriority="low"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-lg bg-background/85 text-foreground transition-colors duration-200 group-hover:bg-accent group-hover:text-background">
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-3 line-clamp-2 text-base font-medium leading-snug text-foreground transition-colors duration-200 group-hover:text-accent">
                    {title}
                  </h3>
                  {v.publishedAt && (
                    <span className="mt-1.5 block text-[13px] tabular-nums text-muted-foreground">
                      {formatDate(v.publishedAt)}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ─────────── PAGE ───────────
export default function EnianLanding({
  episodes,
  source,
  videos,
  posts,
}: {
  episodes: Episode[];
  source: string;
  videos: YouTubeVideo[];
  posts: PostSummary[];
}) {
  return (
    <>
      <TopNav />
      <main id="main" className="midnight min-h-screen bg-background text-foreground">
        <Studio episode={source === "rss" ? episodes[0] : undefined} />
        <Journal posts={posts} />
        <Episodes episodes={source === "rss" ? episodes.slice(1) : []} />
        <Schedule />
        <AboutHost />
        <TuneIn />
        <YouTubeLatest videos={videos} />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
