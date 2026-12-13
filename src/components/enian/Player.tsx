import { useEffect, useRef } from "react";
import { usePlayback, usePlayhead } from "./usePlayback";
import { Link } from "@tanstack/react-router";
import { clock } from "@/lib/enian/listening";
import { Play, Pause, RotateCcw, RotateCw } from "lucide-react";
import type { Episode } from "@/lib/enian/episodes.functions";

// Decorative tape pattern. Progress uses the media clock, not audio samples.
const bars = Array.from({ length: 108 }, (_, i) =>
  Math.round(12 + 76 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.24))),
);
export default function Player({ episode, stale }: { episode: Episode; stale: boolean }) {
  const {
    current,
    active: running,
    state: status,
    duration: length,
    speed,
    cycle,
    toggle,
    ref,
    shelf,
    ready,
    setVisibleHero,
  } = usePlayback();
  const { time: position, seek } = usePlayhead();
  // Attach after the home controls actually mount, even on a delayed route transition.
  const playButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = playButton.current;
    if (!button || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisibleHero(entry.isIntersecting ? episode.id : null),
    );
    observer.observe(button);
    return () => {
      observer.disconnect();
      setVisibleHero(null);
    };
  }, [episode.id, setVisibleHero]);
  const same = current?.id === episode.id;
  const active = same && running,
    state = same ? status : "idle",
    failed = state === "error";
  const time = same ? position : shelf[episode.id]?.seconds || 0,
    duration = same ? length : 0;
  return (
    <>
      <button
        type="button"
        aria-label={active ? "暫停最新一集" : failed ? "重試播放" : "播放最新一集"}
        disabled={!ready}
        ref={playButton}
        data-event="click_cta_primary"
        onClick={() => toggle(episode)}
      >
        {active ? (
          <Pause fill="currentColor" />
        ) : failed ? (
          <RotateCcw />
        ) : (
          <Play fill="currentColor" />
        )}
      </button>
      <div className="min-w-0">
        <div className="signal">
          {stale ? "近期單集 · 暫存" : "最新一集"}
          {episode.episodeNumber ? " / EP " + String(episode.episodeNumber).padStart(3, "0") : ""}
        </div>
        <h2>
          <Link
            to="/episodes/$episodeId"
            params={{ episodeId: episode.id }}
            className="hover:underline"
          >
            {episode.title}
          </Link>
        </h2>
        <div className="deck">
          <div className="timeline">
            <span>{clock(time)}</span>
            <div className="tape" data-playing={state === "playing"}>
              <div aria-hidden="true">
                {bars.map((h, i) => (
                  <i
                    key={i}
                    style={{
                      height: h + "%",
                      animationDelay: -(i % 13) * 0.12 + "s",
                      backgroundColor:
                        duration && i / bars.length < time / duration ? "var(--accent)" : undefined,
                    }}
                  />
                ))}
              </div>
              <input
                type="range"
                aria-label="播放進度"
                aria-valuetext={clock(time)}
                min="0"
                max={duration || episode.durationSec || time}
                disabled={!duration || failed}
                step="1"
                value={time}
                onChange={(e) => seek(e.target.valueAsNumber)}
              />
            </div>
            <span>
              {duration || episode.durationSec
                ? clock(duration || episode.durationSec || 0)
                : "--:--"}
            </span>
          </div>
          <div className="transport">
            <button
              type="button"
              disabled={!duration || failed}
              aria-label="後退 15 秒"
              onClick={() => seek((ref.current?.currentTime ?? time) - 15)}
            >
              <RotateCcw size={17} />
              15
            </button>
            <button
              type="button"
              disabled={!duration || failed}
              aria-label="前進 15 秒"
              onClick={() => seek((ref.current?.currentTime ?? time) + 15)}
            >
              15
              <RotateCw size={17} />
            </button>
            <button
              type="button"
              aria-label={"播放速度 " + speed + " 倍，按下切換"}
              onClick={cycle}
            >
              {speed}×
            </button>
            <Link to="/episodes">所有單集 →</Link>
          </div>
          <div role="status">
            {failed
              ? "音訊暫時無法播放，請重試或選擇其他收聽平台。"
              : state === "loading"
                ? "正在載入音訊…"
                : ""}
          </div>
        </div>
      </div>
    </>
  );
}
