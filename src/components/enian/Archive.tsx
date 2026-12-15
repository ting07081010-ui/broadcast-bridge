import { callback } from "@/lib/enian/callback";
import { CallbackCard } from "./CallbackCard";
import { Link, type UseNavigateResult } from "@tanstack/react-router";
import { Play, Pause, Search, ArrowLeft, ArrowUpRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { TOPIC_SLUGS, type TopicSlug } from "@/lib/blog/types";
import { TOPICS } from "@/lib/blog/topics";
import { matches, tagsFor, numberLabel, clock } from "@/lib/enian/listening";
import type { Episode } from "@/lib/enian/episodes.functions";
import { CONTAINER, TEXT_LINK } from "@/lib/enian/ui";
import { MarksButtons } from "./Playback";
import { usePlayback } from "./usePlayback";
import { FooterBar } from "./primitives";
import { coverTopic, waveformFor, splitTitle } from "@/lib/enian/editions";
import Timeline from "./Timeline";
import type { PostSummary } from "@/lib/blog/types";
import Guide from "./Guide";
import TopNav from "./TopNav";

const views = [
  ["", "所有單集"],
  ["resume", "繼續收聽"],
  ["favorite", "我的收藏"],
  ["later", "稍後收聽"],
];
type Filters = { topic?: TopicSlug; q?: string; view?: string };
function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <TopNav />
      <main id="main" className="records">
        <div className={CONTAINER}>{children}</div>
      </main>
      <FooterBar>
        <Link to="/">回到首頁</Link>
        <Link to="/blog">每日碎念</Link>
      </FooterBar>
    </>
  );
}
function meta(e: Episode, detail = false) {
  const date = new Date(e.pubDate);
  return [
    detail ? "" : numberLabel(e),
    Number.isFinite(+date) ? date.toISOString().slice(0, 10).replaceAll("-", ".") : "",
    e.durationSec && !(detail && waveformFor(e)) ? clock(e.durationSec) : "",
  ]
    .filter(Boolean)
    .join(" / ");
}
function Listen({ item, full = false }: { item: Episode; full?: boolean }) {
  const { current, active, toggle, shelf, ready } = usePlayback();
  const on = current?.id === item.id && active;
  const at = shelf[item.id]?.seconds;
  const label = on ? "暫停" : at ? "續聽 " + clock(at) : "播放";
  return item.audioUrl?.startsWith("https://") ? (
    <button
      className={full ? "record-play" : "round-play"}
      disabled={!ready}
      aria-label={label + " " + item.title}
      onClick={() => toggle(item)}
    >
      {on ? <Pause /> : <Play />}
      {full && label}
    </button>
  ) : (
    <Link className={TEXT_LINK} to="/" hash="tune-in">
      選平台
    </Link>
  );
}
function problem() {
  return (
    <div className="empty">
      <p>暫時無法取得節目資料。</p>
      <Link to="/" hash="tune-in" className={TEXT_LINK}>
        前往收聽平台 →
      </Link>
    </div>
  );
}
export function Archive({
  episodes,
  stale,
  filters,
  navigate,
}: {
  episodes: Episode[];
  stale: boolean;
  filters: Filters;
  navigate: UseNavigateResult<"/episodes/">;
}) {
  const { shelf, volatile } = usePlayback();
  const [limit, setLimit] = useState(20);
  const { q = "", view = "", topic } = filters;
  function change(next: Filters, replace = false) {
    setLimit(20);
    void navigate({ search: next, replace, resetScroll: false });
  }
  const filtered = episodes.filter((e) => {
    const saved = shelf[e.id];
    if (view === "resume" && !saved?.seconds) return false;
    if ((view === "favorite" || view === "later") && !saved?.[view]) return false;
    return (!topic || tagsFor(e.title + " " + e.keywords).includes(topic)) && matches(e, q);
  });
  if (view === "resume")
    filtered.sort((a, b) => (shelf[b.id]?.updated || 0) - (shelf[a.id]?.updated || 0));
  return (
    <Shell>
      <div className="record-head">
        <div>
          <p className="edition">
            MIDNIGHT RADIO / {episodes.length} 集{stale ? " · 暫存" : ""}
          </p>
          <h1>收聽節目</h1>
        </div>
        <label>
          <Search size={19} />
          <input
            type="search"
            placeholder="搜尋集數、標題或關鍵字"
            aria-label="搜尋單集"
            maxLength={100}
            value={q}
            onChange={(e) => change({ ...filters, q: e.target.value || undefined }, true)}
          />
        </label>
      </div>
      <div className="views">
        {views.map(([key, label]) => (
          <button
            key={key}
            aria-pressed={view === key}
            onClick={() => change({ ...filters, view: key || undefined })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="topics">
        <button aria-pressed={!topic} onClick={() => change({ ...filters, topic: undefined })}>
          全部主題
        </button>
        {TOPIC_SLUGS.map((k) => (
          <button
            key={k}
            aria-pressed={topic === k}
            onClick={() => change({ ...filters, topic: k })}
          >
            <img src={"/editions/thumb/" + k + ".webp"} width="36" height="36" alt="" />
            {TOPICS[k].name}
          </button>
        ))}
      </div>
      <p className="archive-note" role="status">
        {filtered.length} 集 ·{" "}
        {volatile ? "瀏覽器未開放儲存，離開後無法保留紀錄。" : "收藏與進度儲存在這台裝置的瀏覽器。"}
      </p>
      {!episodes.length ? (
        problem()
      ) : !filtered.length ? (
        <div className="empty">
          這裡還沒有符合條件的單集。
          <button className={TEXT_LINK} onClick={() => change({})}>
            查看全部
          </button>
        </div>
      ) : (
        <ol className="tracks">
          {filtered.slice(0, limit).map((e) => (
            <li key={e.id}>
              <Listen item={e} />
              <Link to="/episodes/$episodeId" params={{ episodeId: e.id }} className="track-copy">
                <small>
                  {meta(e)}
                  {shelf[e.id]?.seconds ? " · 上次聽到 " + clock(shelf[e.id].seconds!) : ""}
                </small>
                <h2>{e.title}</h2>
              </Link>
              <MarksButtons id={e.id} />
            </li>
          ))}
        </ol>
      )}
      {filtered.length > limit && (
        <button className="load-more" onClick={() => setLimit(limit + 20)}>
          再顯示 {Math.min(20, filtered.length - limit)} 集
        </button>
      )}
    </Shell>
  );
}
export function EpisodePage({
  episode: e,
  stale,
  readings,
}: {
  episode?: Episode;
  stale: boolean;
  readings: PostSummary[];
}) {
  if (!e) return <Shell>{problem()}</Shell>;
  const { series, title } = splitTitle(e.title);
  const topic = coverTopic(e);
  const tags = tagsFor(e.title + " " + (e.keywords || ""));
  return (
    <Shell>
      <Link to="/episodes" className={TEXT_LINK}>
        <ArrowLeft size={17} />
        所有單集
      </Link>
      <article className="liner">
        <div className="album-head">
          <div className="artwork">
            <img
              alt=""
              src={topic ? "/editions/" + topic + ".webp" : "/studio-860.webp"}
              width="508"
              height="508"
            />
            <div>
              <span>{topic ? TOPICS[topic].name : "碎念"}</span>
              {numberLabel(e) || "MIDNIGHT RADIO"}
            </div>
          </div>
          <div>
            <p className="edition">
              {series && series + "　/　"}
              {meta(e, true)}
              {stale ? " · 暫存" : ""}
            </p>
            <h1>{e.id === callback.id ? callback.title : title}</h1>
            <div className="record-actions">
              <Listen item={e} full />
              <MarksButtons id={e.id} />
            </div>
          </div>
        </div>
        {waveformFor(e) && e.audioUrl?.startsWith("https://") && <Timeline episode={e} />}
        <Guide episode={e} />
        {e.id === callback.id ? (
          <CallbackCard original={e.title} />
        ) : (
          e.description && (
            <>
              <h2>單集介紹</h2>
              <div className="excerpt">
                {e.description.split("\n").map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </>
          )
        )}
        {e.link.startsWith("https://") && (
          <a href={e.link} target="_blank" rel="noreferrer" className={TEXT_LINK}>
            到 SoundOn 看完整介紹 <ArrowUpRight size={16} />
          </a>
        )}
        <h2>延伸閱讀</h2>
        {readings.map((reading) => (
          <Link
            key={reading.id}
            className="episode-reading"
            to="/blog/posts/$postId"
            params={{ postId: reading.path }}
          >
            <img
              src={"/editions/thumb/" + reading.topic + ".webp"}
              width="84"
              height="84"
              loading="lazy"
              alt=""
            />
            <div>
              <small>
                {TOPICS[reading.topic].name}選讀 · 約 {reading.readingMinutes} 分鐘
              </small>
              <strong>{reading.title}</strong>
            </div>
            <ArrowUpRight size={20} />
          </Link>
        ))}
        <div className="reading-links">
          {tags.map((topic) => (
            <Link key={topic} to="/blog/topic/$topic" params={{ topic }}>
              {TOPICS[topic].name}專欄 →
            </Link>
          ))}
          <Link to="/blog">每日碎念 →</Link>
        </div>
      </article>
    </Shell>
  );
}
