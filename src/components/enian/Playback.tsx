import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Pause, Play, X, RotateCcw, RotateCw, Heart, Clock3 } from "lucide-react";
import type { Episode } from "@/lib/enian/episodes.functions";
import { clock, resumePosition } from "@/lib/enian/listening";
import "./playback.css";
import { usePlayback, Playback, useDeck, usePlayhead } from "./usePlayback";

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const deck = useDeck();
  const { ref, selected, pendingStart, stored, save, setState, setDuration } = deck;
  return (
    <Playback.Provider value={deck}>
      <audio
        ref={ref}
        preload="none"
        onLoadedMetadata={(e) => {
          const a = e.currentTarget,
            ep = selected.current;
          if (!ep || !Number.isFinite(a.duration)) return;
          const at = resumePosition(
            pendingStart.current ?? stored.current[ep.id]?.seconds,
            a.duration,
          );
          pendingStart.current = undefined;
          if (at) a.currentTime = at;
          setDuration(a.duration);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onPlaying={() => setState("playing")}
        onWaiting={(e) => {
          if (!e.currentTarget.paused) setState("loading");
        }}
        onPause={(e) => {
          if (e.currentTarget.paused && !e.currentTarget.error) {
            setState("idle");
            save();
          }
        }}
        onEnded={() => {
          setState("idle");
          save();
        }}
        onError={(e) => {
          if (selected.current && e.currentTarget.error) setState("error");
        }}
        onSeeked={save}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          const ep = selected.current;
          if (ep && Math.abs((stored.current[ep.id]?.seconds || 0) - t) >= 5) save();
        }}
      />
      {children}
      {deck.current && deck.current.id !== deck.visibleHero && <Mini episode={deck.current} />}
    </Playback.Provider>
  );
}
function Mini({ episode }: { episode: Episode }) {
  const { time, seek } = usePlayhead();
  const { duration, toggle, state, active, cycle, speed, stop } = usePlayback();
  return (
    <>
      <div className="dock-space" />
      <aside className="dock" aria-label="隨身播放器">
        <div className="dock-inner">
          <button
            className="round-play"
            onClick={() => toggle(episode)}
            aria-label={active ? "暫停收聽" : state === "error" ? "重試播放" : "繼續收聽"}
          >
            {active ? <Pause /> : state === "error" ? <RotateCcw /> : <Play />}
          </button>
          <Link className="dock-title" to="/episodes/$episodeId" params={{ episodeId: episode.id }}>
            <small>
              {state === "error"
                ? "播放失敗，請重試"
                : state === "loading"
                  ? "載入中…"
                  : active
                    ? "正在收聽"
                    : "已暫停"}{" "}
              · {clock(time)} / {clock(duration || episode.durationSec || 0)}
            </small>
            <strong>{episode.title}</strong>
          </Link>
          <button
            className="skip back"
            disabled={!duration}
            aria-label="隨身播放器後退 15 秒"
            onClick={() => seek(time - 15)}
          >
            <RotateCcw size={24} />
            <span>15</span>
          </button>
          <input
            type="range"
            min="0"
            step="1"
            max={duration}
            value={time}
            disabled={!duration}
            aria-label="隨身播放進度"
            aria-valuetext={clock(time)}
            onChange={(e) => seek(e.target.valueAsNumber)}
          />
          <button
            className="skip forward"
            disabled={!duration}
            aria-label="隨身播放器前進 15 秒"
            onClick={() => seek(time + 15)}
          >
            <RotateCw size={24} />
            <span>15</span>
          </button>
          <button aria-label={"播放速度 " + speed + " 倍，按下切換"} onClick={cycle}>
            {speed}×
          </button>
          <button aria-label="關閉播放器" onClick={stop}>
            <X size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}
export function MarksButtons({ id }: { id: string }) {
  const { shelf, mark, ready } = usePlayback();
  const saved = shelf[id] || {};
  return (
    <div className="marks">
      {(["favorite", "later"] as const).map((k) => {
        const Icon = k === "favorite" ? Heart : Clock3;
        const label = k === "favorite" ? "收藏" : "稍後收聽";
        return (
          <button
            disabled={!ready}
            key={k}
            aria-label={label}
            title={label}
            aria-pressed={!!saved[k]}
            onClick={() => mark(id, { [k]: !saved[k] })}
          >
            <Icon size={18} fill={saved[k] && k === "favorite" ? "currentColor" : "none"} />
          </button>
        );
      })}
    </div>
  );
}
