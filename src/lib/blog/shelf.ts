export type Entry = { id: string; progress: number; saved: boolean };
type Change = Partial<Omit<Entry, "id">> & { remove?: boolean };
const key = "enian.reading.v1";
const limit = 500;
export function readShelf(raw: string | null): Entry[] {
  try {
    const input: unknown = JSON.parse(raw || "[]");
    if (!Array.isArray(input)) return [];
    const seen = new Set<string>();
    const entries: Entry[] = [];
    for (const item of input) {
      if (
        !item ||
        typeof item.id !== "string" ||
        !item.id ||
        seen.has(item.id) ||
        typeof item.saved !== "boolean" ||
        !Number.isFinite(item.progress) ||
        item.progress < 0 ||
        item.progress > 1
      )
        continue;
      seen.add(item.id);
      entries.push({ id: item.id, saved: item.saved, progress: item.progress });
      if (entries.length === limit) break;
    }
    return entries;
  } catch {
    return [];
  }
}
export function updateEntry(entries: Entry[], id: string, change: Change) {
  const old = entries.find((e) => e.id === id);
  const rest = entries.filter((e) => e.id !== id);
  if (change.remove) return rest;
  const saved = change.saved ?? old?.saved ?? false;
  const progress = Math.max(old?.progress ?? 0, change.progress ?? 0);
  if (!saved && (!progress || progress >= 1)) return rest;
  return [{ id, saved, progress }, ...rest].slice(0, limit);
}
export function progressAt(top: number, height: number, visible: number) {
  if (height <= visible * 2 || top >= 0) return 0;
  return Math.min(1, -top / (height - visible));
}
export function loadShelf() {
  try {
    return readShelf(localStorage.getItem(key));
  } catch {
    return [];
  }
}
export function writeEntry(id: string, change: Change) {
  try {
    const next = updateEntry(readShelf(localStorage.getItem(key)), id, change);
    localStorage.setItem(key, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}
