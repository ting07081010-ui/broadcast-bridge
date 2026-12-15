import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import type { Episode } from "@/lib/enian/episodes.functions";
import { chapterAt, guideFor, splitTitle } from "@/lib/enian/editions";
import { clock, numberLabel, resumePosition } from "@/lib/enian/listening";
import { usePlayback, usePlayhead } from "./usePlayback";
import { ListMusic, Play, X } from "lucide-react";

type GuideProps = { episode: Episode };

function Chapters({
  episode,
  items,
  onSelect,
}: GuideProps & {
  items: [number, string][];
  onSelect?: () => void;
}) {
  const { current, ready, toggle, shelf } = usePlayback();
  const { time } = usePlayhead();
  const saved = resumePosition(shelf[episode.id]?.seconds, episode.durationSec ?? 0);
  const index = chapterAt(items, current?.id === episode.id ? time : saved || undefined);
  return (
    <ol>
      {items.map(([at, label], i) => (
        <li key={at}>
          <button
            type="button"
            disabled={!ready}
            aria-current={index === i ? "step" : undefined}
            data-event="play_chapter"
            data-location={onSelect ? "home" : "episode"}
            data-second={at}
            onClick={() => {
              toggle(episode, at);
              onSelect?.();
            }}
          >
            <Play size={15} aria-hidden="true" />
            <span>{clock(at)}</span>
            {label}
          </button>
        </li>
      ))}
    </ol>
  );
}

const hint = "依節目內容整理，點選即可從約略時間開始收聽。";

export default function Guide({ episode }: GuideProps) {
  const items = guideFor(episode);
  if (!items?.length) return null;
  return (
    <section className="guide" aria-label="章節導聽">
      <h2>章節導聽</h2>
      <p>{hint}</p>
      <Chapters episode={episode} items={items} />
    </section>
  );
}

export function StudioGuide({ episode }: GuideProps) {
  const [open, setOpen] = useState(false);
  const items = guideFor(episode);
  if (!items?.length) return null;
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="chapter-trigger" aria-label="章節導聽" data-event="open_chapters">
        <ListMusic size={18} aria-hidden="true" />
        章節
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="chapter-shade" />
        <Dialog.Content className="chapter-sheet">
          <div className="chapter-heading">
            <div className="signal">{numberLabel(episode)} · 章節導聽</div>
            <Dialog.Close aria-label="關閉章節導聽">
              <X size={20} />
            </Dialog.Close>
          </div>
          <Dialog.Title>{splitTitle(episode.title).title}</Dialog.Title>
          <Dialog.Description>{hint}</Dialog.Description>
          <div className="guide">
            <Chapters episode={episode} items={items} onSelect={() => setOpen(false)} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
