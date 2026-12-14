import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Headphones, Play, Pause, ArrowUpRight } from "lucide-react";
import type { TopicSlug } from "@/lib/blog/types";
import { TOPICS } from "@/lib/blog/topics";
import { getListeningPicks, type Episode } from "@/lib/enian/episodes.functions";
import { clock, numberLabel } from "@/lib/enian/listening";
import { usePlayback } from "@/components/enian/usePlayback";

// Enhancement only. A slow feed never blocks rendering or navigating written content.
export default function ListenAlong({ topic }: { topic: TopicSlug }) {
  const { current, active, toggle, ready } = usePlayback();
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState<Partial<Record<TopicSlug, Episode>> | null>();
  useEffect(() => {
    let alive = true;
    getListeningPicks()
      .then((result) => {
        if (alive) setItems(Object.keys(result).length ? result : null);
      })
      .catch(() => {
        if (alive) setItems(null);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  const ep = items?.[topic];
  const on = active && ep && current?.id === ep.id;
  return (
    <aside className="listen-along" aria-label="同主題選聽">
      <div className="folio-label">
        <Headphones size={16} /> 同主題選聽
      </div>
      {items === null && (
        <div className="mt-2 text-sm text-ink-muted">
          選聽暫時無法載入。
          <button
            type="button"
            className="min-h-11 cursor-pointer underline underline-offset-4"
            onClick={() => {
              setItems(undefined);
              setAttempt((n) => n + 1);
            }}
          >
            重新載入選聽
          </button>
        </div>
      )}
      {ep && (
        <div className="listen-row">
          {ep.audioUrl?.startsWith("https://") && (
            <button
              type="button"
              disabled={!ready}
              aria-label={(on ? "暫停" : "播放") + ep.title}
              onClick={() => toggle(ep)}
            >
              {on ? <Pause size={18} /> : <Play size={18} />}
            </button>
          )}
          <Link to="/episodes/$episodeId" params={{ episodeId: ep.id }}>
            <small>
              {numberLabel(ep)}
              {ep.durationSec ? "　/　" + clock(ep.durationSec) : ""}
            </small>
            {ep.title}
          </Link>
        </div>
      )}
      <Link to="/episodes" search={{ topic }} className="folio-link">
        所有{TOPICS[topic].name}單集 <ArrowUpRight size={16} />
      </Link>
    </aside>
  );
}
