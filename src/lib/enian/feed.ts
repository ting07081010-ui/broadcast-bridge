/** 限制外部來源的連線與讀取時間，避免拖慢首頁。 */
export async function fetchFeed(
  url: string,
  timeoutMs = 5000,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(url, {
      headers: { "User-Agent": "EnianPodcastSite/1.0" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

// Keep only successful, parsed public data. No cross-request promises on Workers.
export function cachedFeed<T>(load: () => Promise<T[]>, now = Date.now) {
  let saved: { items: T[]; time: number } | undefined;
  return async () => {
    if (saved && now() - saved.time < 300_000) return { items: saved.items, stale: false };
    try {
      const items = await load();
      if (!items.length) throw new Error("No usable feed entries");
      saved = { items, time: now() };
      return { items, stale: false };
    } catch (error) {
      if (saved && now() - saved.time < 86400000) return { items: saved.items, stale: true };
      throw error;
    }
  };
}
