import { useEffect, useState, type RefObject } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Bookmark, BookOpen, ChevronDown, X } from "lucide-react";
import { getReadingIndex } from "@/lib/blog/posts.functions";
import { loadShelf, writeEntry, type Entry } from "@/lib/blog/shelf";
import { TOPICS } from "@/lib/blog/topics";

const label = (progress: number) =>
  progress === 1
    ? "已讀完"
    : progress > 0
      ? "續讀 " + Math.max(1, Math.floor(progress * 100)) + "%"
      : "稍後閱讀";
function resume(target: HTMLElement | null, progress: number) {
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const offset = progress * Math.max(0, rect.height - window.innerHeight);
  window.scrollTo({ top: window.scrollY + rect.top + offset, behavior: "instant" });
}
export function ReadingActions({ id, body }: { id: string; body: RefObject<HTMLElement | null> }) {
  const [entry, setEntry] = useState<Entry>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const current = loadShelf().find((item) => item.id === id);
    setEntry(current);
    if (current?.progress && current.progress < 1 && location.hash === "#continue") {
      const frame = requestAnimationFrame(() => resume(body.current, current.progress));
      return () => cancelAnimationFrame(frame);
    }
  }, [id, body]);
  const saved = !!entry?.saved;
  return (
    <>
      <button
        type="button"
        className="reading-action"
        aria-pressed={saved}
        onClick={() => {
          const next = writeEntry(id, { saved: !saved });
          setFailed(!next);
          if (next) setEntry(next.find((item) => item.id === id));
        }}
      >
        <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
        {saved ? "已收藏" : "稍後閱讀"}
      </button>
      {entry && entry.progress > 0 && entry.progress < 1 && (
        <button
          type="button"
          className="reading-action"
          onClick={() => resume(body.current, entry.progress)}
        >
          {label(entry.progress)}
        </button>
      )}
      {failed && <span role="status">此瀏覽器無法儲存閱讀記錄</span>}
    </>
  );
}

export default function ReadingShelf() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [posts, setPosts] = useState<Awaited<ReturnType<typeof getReadingIndex>>>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const hash = useLocation({ select: (l) => l.hash });
  useEffect(() => {
    if (hash === "reading-list") setOpen(true);
  }, [hash]);
  useEffect(() => {
    const refresh = () => setEntries(loadShelf());
    refresh();
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
    };
  }, []);
  useEffect(() => {
    if (!open || !entries.length || posts) return;
    let alive = true;
    setFailed(false);
    getReadingIndex()
      .then((list) => {
        if (alive) setPosts(list);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [open, entries.length, posts]);
  const rows = entries.flatMap((e) => {
    const post = posts?.find((p) => p.id === e.id);
    return post ? [{ ...e, post }] : [];
  });
  return (
    <section id="reading-list" className="reading-shelf">
      <button
        type="button"
        className="shelf-toggle"
        aria-expanded={open}
        aria-controls="shelf-content"
        onClick={() => setOpen(!open)}
      >
        <BookOpen size={17} />
        我的閱讀 <span>{entries.length ? entries.length + " 篇" : "收藏與續讀"}</span>
        <ChevronDown size={16} />
      </button>
      <div hidden={!open} id="shelf-content">
        <p>此瀏覽器會記住長文進度。點選「稍後閱讀」可保留讀完的文章。</p>
        {failed && <p role="status">暫時無法更新，請稍後重試。</p>}
        {!!entries.length && !posts && !failed && <p role="status">正在整理閱讀清單…</p>}
        {posts && entries.length > rows.length && (
          <p>
            部分文章已無法讀取。
            <button
              className="underline min-h-11"
              onClick={() => {
                for (const entry of entries)
                  if (!rows.some((r) => r.id === entry.id)) writeEntry(entry.id, { remove: true });
                setEntries(loadShelf());
              }}
            >
              清除失效記錄
            </button>
          </p>
        )}
        <ul>
          {rows.map(({ id, post, progress, saved }) => (
            <li key={id}>
              <img src={"/editions/thumb/" + post.topic + ".webp"} width="56" height="56" alt="" />
              <Link
                to="/blog/posts/$postId"
                params={{ postId: post.path }}
                hash={progress > 0 && progress < 1 ? "continue" : undefined}
              >
                <small>
                  {saved && <Bookmark size={13} fill="currentColor" />}
                  {TOPICS[post.topic].name} / {label(progress)}
                </small>
                {post.title}
              </Link>
              <button
                aria-label={"移除閱讀記錄 " + post.title}
                onClick={() => {
                  const next = writeEntry(id, { remove: true });
                  if (next) setEntries(next);
                  else setFailed(true);
                }}
              >
                <X size={17} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
