import type { Episode } from "@/lib/enian/episodes.functions";
import { guideFor } from "@/lib/enian/editions";
import { clock } from "@/lib/enian/listening";
import { usePlayback, usePlayhead } from "./usePlayback";
import { Play } from "lucide-react";

export default function Guide({ episode }: { episode: Episode }) {
  const { current, ready, toggle } = usePlayback();
  const { time } = usePlayhead();
  const items = guideFor(episode);
  if (!items?.length) return null;
  return (
    <section className="guide" aria-label="章節導聽">
      <h2>章節導聽</h2>
      <p>依節目內容整理，點選即可從約略時間開始收聽。</p>
      <ol>
        {items.map(([at, label], i) => (
          <li key={at}>
            <button
              disabled={!ready}
              aria-current={
                current?.id === episode.id && time >= at && time < (items[i + 1]?.[0] ?? Infinity)
                  ? "step"
                  : undefined
              }
              onClick={() => toggle(episode, at)}
            >
              <Play size={15} />
              <span>{clock(at)}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
