import Player from "./Player";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Episode } from "@/lib/enian/episodes.functions";
import { PODCAST } from "@/lib/enian/constants";
import { CONTAINER } from "@/lib/enian/ui";
import "./studio.css";
const FREQUENCY = Number.parseFloat(PODCAST.frequency.replace(/[^\d.]/g, "")) || 92.1;
const DIAL_MIN_MHZ = 88;
const DIAL_MAX_MHZ = 108;
const DIAL_LABELS = [88, 92, 96, 100, 104, 108];

/** FM 調頻刻度：指針停在節目頻率上（純裝飾，取代原本的彩色光暈）。 */
function TunerDial() {
  const x = (mhz: number) => 10 + ((mhz - DIAL_MIN_MHZ) / (DIAL_MAX_MHZ - DIAL_MIN_MHZ)) * 280;
  const ticks = Array.from(
    { length: (DIAL_MAX_MHZ - DIAL_MIN_MHZ) * 2 + 1 },
    (_, i) => DIAL_MIN_MHZ + i / 2,
  );
  return (
    <svg viewBox="0 0 300 46" className="w-full" aria-hidden="true">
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
            stroke={isLabelled ? "#e4b077" : "#826646"}
          />
        );
      })}
      {DIAL_LABELS.map((mhz) => (
        <text
          key={mhz}
          x={x(mhz)}
          y={42}
          textAnchor="middle"
          className="fill-current font-mono text-[11px]"
        >
          {mhz}
        </text>
      ))}
      <line
        x1={x(FREQUENCY)}
        x2={x(FREQUENCY)}
        y1={3}
        y2={30}
        strokeWidth={2}
        strokeLinecap="round"
        className="stroke-accent"
      />
    </svg>
  );
}

export default function Studio({ episode, stale }: { stale: boolean; episode?: Episode }) {
  return (
    <section id="top" className="studio">
      <img
        src="/studio.webp"
        srcSet="/studio-860.webp 860w, /studio.webp 1672w"
        sizes="(max-width: 640px) 100vw, (max-width: 1080px) 1150px, 100vw"
        width={1672}
        height={941}
        alt=""
        fetchPriority="high"
        className="studio-photo"
      />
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
          <div className="studio-links">
            <a href="#picks-title">
              挑一集聽 <ArrowDown size={15} />
            </a>
            <Link to="/blog">
              讀一篇碎念 <ArrowRight size={15} />
            </Link>
          </div>
        </div>
        <div className="broadcast" id="first-listen">
          {episode?.audioUrl?.startsWith("https://") ? (
            <Player key={episode.audioUrl} episode={episode} stale={stale} />
          ) : (
            <>
              <a href="#tune-in" aria-label="選擇收聽平台">
                <ArrowUpRight />
              </a>
              <div>
                <p className="signal">收聽節目</p>
                <h2>{episode?.title || "在你喜歡的平台，聽大 E 碎念。"}</h2>
                <a
                  className="text-accent inline-flex items-center min-h-11"
                  href={episode?.link.startsWith("https://") ? episode.link : "#tune-in"}
                >
                  {episode?.link.startsWith("https://") ? "前往單集" : "選擇收聽平台"} ↗
                </a>
              </div>
            </>
          )}
          <div className="dial" aria-hidden="true">
            <div>
              <strong>{FREQUENCY}</strong>
              <span>虛擬頻率</span>
            </div>
            <TunerDial />
          </div>
        </div>
      </div>
    </section>
  );
}
