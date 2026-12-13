import { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";
import type { Episode } from "@/lib/enian/episodes.functions";
import { parseShelf, resumePosition, type Marks, type Shelf } from "@/lib/enian/listening";
const key = "enian.listening.v1";
export function useDeck() {
  const ref = useRef<HTMLAudioElement>(null);
  const pendingStart = useRef<number | undefined>(undefined);
  const selected = useRef<Episode | null>(null);
  const [current, setCurrent] = useState<Episode | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [shelf, setShelf] = useState<Shelf>({});
  const stored = useRef<Shelf>({});
  const [visibleHero, setVisibleHero] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [volatile, setVolatile] = useState(false);
  const active = state === "playing" || state === "loading";
  const mark = useCallback((id: string, changes: Marks) => {
    const data = { ...stored.current, [id]: { ...stored.current[id], ...changes } };
    stored.current = data;
    setShelf(data);
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      setVolatile(true);
    }
  }, []);
  const save = useCallback(() => {
    const a = ref.current,
      ep = selected.current;
    if (!ep || !a || !Number.isFinite(a.duration) || !a.readyState) return;
    mark(ep.id, {
      seconds: a.ended ? 0 : resumePosition(a.currentTime, a.duration),
      updated: Date.now(),
    });
  }, [mark]);
  useEffect(() => {
    try {
      stored.current = parseShelf(localStorage.getItem(key));
      setShelf(stored.current);
    } catch {
      setVolatile(true);
    }
    setReady(true);
    const hide = () => {
      if (document.hidden) save();
    };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [save]);
  function toggle(ep: Episode, start?: number) {
    const a = ref.current;
    if (!a || !ep.audioUrl?.startsWith("https://")) return;
    const same = selected.current?.id === ep.id;
    if (same && start === undefined && !a.paused) {
      a.pause();
      save();
      setState("idle");
      return;
    }
    if (!same || state === "error") {
      if (!same) save();
      selected.current = ep;
      setCurrent(ep);
      setDuration(0);
      pendingStart.current = start;
      a.src = ep.audioUrl;
    } else if (start !== undefined) {
      if (a.readyState && Number.isFinite(a.duration)) {
        a.currentTime = Math.min(start, a.duration);
      } else pendingStart.current = start;
      if (!a.paused) return;
    }
    a.playbackRate = speed;
    setState("loading");
    void a.play().catch((error) => {
      if (error.name !== "AbortError" && selected.current === ep) setState("error");
    });
  }
  function stop() {
    save();
    pendingStart.current = undefined;
    selected.current = null;
    setCurrent(null);
    setState("idle");
    setDuration(0);
    const a = ref.current;
    if (a) {
      a.pause();
      a.removeAttribute("src");
      a.load();
    }
  }
  function seek(n: number) {
    if (!duration || !ref.current) return;
    const target = Math.max(0, Math.min(n, duration));
    ref.current.currentTime = target;
  }
  function cycle() {
    const n = speed === 2 ? 1 : speed + 0.25;
    setSpeed(n);
    if (ref.current) ref.current.playbackRate = n;
  }
  return {
    ref,
    pendingStart,
    selected,
    state,
    setState,
    duration,
    setDuration,
    active,
    current,
    toggle,
    seek,
    stop,
    cycle,
    speed,
    save,
    shelf,
    mark,
    visibleHero,
    setVisibleHero,
    ready,
    volatile,
    stored,
  };
}
type Deck = ReturnType<typeof useDeck>;
export const Playback = createContext<Deck | null>(null);
export function usePlayback() {
  const deck = useContext(Playback);
  if (!deck) throw Error("Missing playback provider");
  return deck;
}

// Only progress controls need a render on each media tick, not every archive row.
export function usePlayhead() {
  const { ref, seek } = usePlayback();
  const [time, setTime] = useState(0);
  useEffect(() => {
    const audio = ref.current;
    if (!audio) return;
    const sync = () => setTime(audio.currentTime);
    const events = ["timeupdate", "seeking", "emptied", "loadedmetadata"];
    sync();
    events.forEach((event) => audio.addEventListener(event, sync));
    return () => events.forEach((event) => audio.removeEventListener(event, sync));
  }, [ref]);
  return {
    time,
    seek: (target: number) => {
      seek(target);
      setTime(ref.current?.currentTime ?? 0);
    },
  };
}
