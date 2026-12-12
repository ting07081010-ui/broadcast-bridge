import { useRef, useState } from "react";
import { Play, Pause, RotateCcw, RotateCw } from "lucide-react";
import type { Episode } from "@/lib/enian/episodes.functions";

// Decorative tape pattern. Progress uses the media clock, not audio samples.
const bars = Array.from({ length: 108 }, (_, i) =>
  Math.round(12 + 76 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.24))),
);
function clock(value: number) {
  const seconds = Math.floor(value);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
export default function Player({ episode, stale }: { episode: Episode; stale: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const active = state === "playing" || state === "loading";
  const failed = state === "error";
  const seek = (seconds: number) => {
    if (!ref.current || !duration) return;
    const target = Math.min(duration, Math.max(0, seconds));
    setTime(target);
    ref.current.currentTime = target;
  };
  function toggle() {
    const audio = ref.current;
    if (!audio) return;
    if (active) {
      audio.pause();
      setState("idle");
      return;
    }
    if (failed) {
      setTime(0);
      setDuration(0);
      audio.load();
    }
    audio.playbackRate = speed;
    setState("loading");
    void audio.play().catch((e) => {
      if (e.name !== "AbortError") setState("error");
    });
  }
  return (
    <>
      <button
        type="button"
        aria-label={active ? "暫停最新一集" : failed ? "重試播放" : "播放最新一集"}
        data-event="click_cta_primary"
        onClick={toggle}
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
        <h2>{episode.title}</h2>
        <audio
          ref={ref}
          preload="none"
          src={episode.audioUrl}
          onPlaying={() => setState("playing")}
          onWaiting={(e) => {
            if (!e.currentTarget.paused) setState("loading");
          }}
          onPause={(e) => {
            if (!e.currentTarget.error) setState("idle");
          }}
          onEnded={() => setState("idle")}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onDurationChange={(e) => {
            const d = e.currentTarget.duration;
            setDuration(Number.isFinite(d) && d > 0 ? d : 0);
          }}
          onError={() => setState("error")}
        />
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
                max={duration}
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
              onClick={() => {
                const next = speed >= 2 ? 1 : speed + 0.25;
                setSpeed(next);
                if (ref.current) ref.current.playbackRate = next;
              }}
            >
              {speed}×
            </button>
            <a href="#tune-in">收聽平台 ↗</a>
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
