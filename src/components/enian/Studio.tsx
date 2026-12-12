import { useState, useRef } from "react";
import { Play, Pause, ArrowUpRight } from "lucide-react";
import type { Episode } from "@/lib/enian/episodes.functions";
import { PODCAST } from "@/lib/enian/constants";
import { CONTAINER } from "@/lib/enian/ui";
import "./studio.css";
const DIAL_MIN_MHZ = 88;
const DIAL_MAX_MHZ = 108;
const DIAL_LABELS = [88, 92, 96, 100, 104, 108];

/** FM 調頻刻度：指針停在節目頻率上（純裝飾，取代原本的彩色光暈）。 */
function TunerDial() {
  const station = Number.parseFloat(PODCAST.frequency.replace(/[^\d.]/g, "")) || 92.1;
  const x = (mhz: number) => 10 + ((mhz - DIAL_MIN_MHZ) / (DIAL_MAX_MHZ - DIAL_MIN_MHZ)) * 280;
  const ticks = Array.from(
    { length: (DIAL_MAX_MHZ - DIAL_MIN_MHZ) * 2 + 1 },
    (_, i) => DIAL_MIN_MHZ + i / 2,
  );
  return (
    <svg viewBox="0 0 300 46" className="mt-5 w-full" aria-hidden="true">
      {ticks.map((mhz) => {
        const isLabelled = mhz % 4 === 0;
        const isWhole = Number.isInteger(mhz);
        return (
          <line
            key={mhz}
            x1={x(mhz)}
            x2={x(mhz)}
            y1={isLabelled ? 8 : isWhole ? 15 : 19}
            y2={26}
            strokeWidth={1}
            className={isLabelled ? "stroke-muted-foreground" : "stroke-border"}
          />
        );
      })}
      {DIAL_LABELS.map((mhz) => (
        <text
          key={mhz}
          x={x(mhz)}
          y={42}
          textAnchor="middle"
          className="fill-muted-foreground font-mono text-[9px]"
        >
          {mhz}
        </text>
      ))}
      <line
        x1={x(station)}
        x2={x(station)}
        y1={3}
        y2={30}
        strokeWidth={2}
        strokeLinecap="round"
        className="stroke-accent"
      />
    </svg>
  );
}

export default function Studio({ episode }: { episode?: Episode }) {
  return (
    <section id="top" className="studio">
      <img src="/studio.webp" alt="" fetchPriority="high" className="studio-photo" />
      <div className={CONTAINER}>
        <div className="intro">
          <div className="signal">MIDNIGHT RADIO / 大 E 主持</div>
          <h1>
            世界很吵，
            <br />
            <em>我們慢慢聊。</em>
          </h1>
          <p>
            我是大 E，白天在大學教資訊。
            <br />
            陪你聊科技、信仰和家裡的大小事。
          </p>
        </div>
        <OnDemand key={episode?.id} episode={episode} />
      </div>
    </section>
  );
}
function OnDemand({ episode }: { episode?: Episode }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const playable = episode?.audioUrl?.startsWith("https://") && !failed;
  const href =
    !failed && episode?.link.startsWith("https://") && episode.link !== episode.audioUrl
      ? episode.link
      : "#tune-in";
  return (
    <div id="first-listen" className="broadcast">
      {playable ? (
        <button
          type="button"
          data-event="click_cta_primary"
          aria-label={playing ? "暫停最新一集" : "播放最新一集"}
          onClick={() => {
            const audio = ref.current;
            if (!audio) return;
            if (audio.paused)
              void audio.play().catch((error) => {
                if (error.name !== "AbortError") setFailed(true);
              });
            else audio.pause();
          }}
        >
          {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
      ) : (
        <a href={href} aria-label={href === "#tune-in" ? "選擇收聽平台" : "前往單集"}>
          <ArrowUpRight />
        </a>
      )}
      <div className="min-w-0">
        <div className="signal">
          {episode ? "最新一集" : "收聽節目"}{" "}
          {episode?.episodeNumber ? " · EP " + episode.episodeNumber : ""}
        </div>
        <h2>{episode?.title || "在 Spotify、Apple Podcasts 或 YouTube 收聽"}</h2>
        {playable && (
          <audio
            ref={ref}
            aria-label="最新單集"
            controls
            preload="none"
            src={episode?.audioUrl}
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => setFailed(true)}
          />
        )}
        {failed && <p role="status">音訊暫時無法播放，請改用收聽平台。</p>}
        {!playable && (
          <a href={href} className="text-accent inline-flex items-center min-h-11">
            {href === "#tune-in" ? "選擇平台" : "前往單集"} ↗
          </a>
        )}
      </div>
      <div className="dial" aria-hidden="true">
        {PODCAST.frequency}
        <TunerDial />
      </div>
    </div>
  );
}
