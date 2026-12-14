import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Play, Pause } from "lucide-react";
import { TOPICS } from "@/lib/blog/topics";
import { numberLabel, clock } from "@/lib/enian/listening";
import type { Selection } from "@/lib/enian/editions";
import { CONTAINER } from "@/lib/enian/ui";
import { usePlayback } from "./usePlayback";

export default function FirstListen({ choices }: { choices: Selection[] }) {
  const [id, select] = useState<string>();
  const { current, active, toggle, ready, shelf } = usePlayback();
  const pick = choices.find((p) => p.id === id) ?? choices[0];
  if (!pick)
    return (
      <div id="picks-title" className={CONTAINER}>
        <Link className="text-accent inline-flex items-center min-h-12" to="/episodes">
          瀏覽所有單集 →
        </Link>
      </div>
    );
  const { episode, topic } = pick;
  const on = current?.id === episode.id && active;
  const saved = shelf[episode.id]?.seconds;
  return (
    <section className="first-picks" aria-labelledby="picks-title">
      <div className={CONTAINER}>
        <div className="pick-heading">
          <div>
            <p className="signal">FIRST LISTEN</p>
            <h2 id="picks-title">第一次來，從這裡聽。</h2>
          </div>
          <Link to="/episodes">
            所有單集 <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="pick-layout">
          <div className="pick-grid" role="group" aria-label="選擇導聽主題">
            {choices.map((c) => (
              <button
                type="button"
                key={c.id}
                aria-pressed={pick.id === c.id}
                aria-controls="pick-story"
                onClick={() => select(c.id)}
              >
                <img
                  src={"/editions/thumb/" + c.topic + ".webp"}
                  width="256"
                  height="256"
                  loading="lazy"
                  alt=""
                />
                <span>{TOPICS[c.topic].name}</span>
              </button>
            ))}
          </div>
          <div className="pick-story" id="pick-story">
            <div aria-live="polite" aria-atomic="true">
              <p className="signal">
                {TOPICS[topic].name}
                {"　/　"}
                {numberLabel(episode)}
                {episode.durationSec ? "　/　" + clock(episode.durationSec) : ""}
              </p>
              <h3>
                <Link to="/episodes/$episodeId" params={{ episodeId: episode.id }}>
                  {pick.title}
                </Link>
              </h3>
              <p>{pick.note}</p>
            </div>
            <div className="pick-controls">
              {episode.audioUrl?.startsWith("https://") && (
                <button className="record-play" disabled={!ready} onClick={() => toggle(episode)}>
                  {on ? <Pause size={18} /> : <Play size={18} />}
                  {on ? "暫停" : saved ? "續聽 " + clock(saved) : "聽這一集"}
                </button>
              )}
              <Link to="/episodes/$episodeId" params={{ episodeId: episode.id }}>
                單集介紹 <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
