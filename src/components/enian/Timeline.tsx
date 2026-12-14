import type { Episode } from "@/lib/enian/episodes.functions";
import { clock } from "@/lib/enian/listening";
import { waveformFor } from "@/lib/enian/editions";
import { usePlayback, usePlayhead } from "./usePlayback";

export default function Timeline({ episode }: { episode: Episode }) {
  const { current, state, duration, shelf } = usePlayback();
  const { time, seek } = usePlayhead();
  const same = current?.id === episode.id;
  const position = same ? time : shelf[episode.id]?.seconds || 0;
  const total = (same && duration) || episode.durationSec || 0;
  const bars = waveformFor(episode);
  return (
    <div className="timeline">
      <span>{clock(position)}</span>
      <div className="tape" data-wave={!!bars}>
        <div aria-hidden="true">
          {bars?.map((h, i) => (
            <i
              key={i}
              style={{
                height: Math.max(4, h) + "%",
                backgroundColor: i / bars.length < position / total ? "var(--accent)" : undefined,
              }}
            />
          ))}
        </div>
        <input
          type="range"
          aria-label="播放進度"
          aria-valuetext={clock(position)}
          min="0"
          max={total || position}
          disabled={!same || !duration || state === "error"}
          step="1"
          value={position}
          onChange={(e) => seek(e.target.valueAsNumber)}
        />
      </div>
      <span>{total ? clock(total) : "--:--"}</span>
    </div>
  );
}
