import {
  DEFAULT_POSTHOG_HOST,
  loadPostHog,
  type PostHogClient,
  type Properties,
} from "./posthog.ts";

const CAMPAIGN_KEY = "emting.analytics.first-touch";
const INTERNAL_KEY = "emting.analytics.internal";
const ENGAGEMENT_MS = 30_000;
const MAX_PENDING_ACTIONS = 100;

function campaign(url: URL): Properties {
  const entries = [...url.searchParams].filter(
    ([key, value]) => /^utm_[a-z0-9_]+$/.test(key) && value,
  );
  return Object.fromEntries(entries);
}

function firstTouch(browser: Window, url: URL): Properties {
  const incoming = campaign(url);
  try {
    const saved = browser.localStorage.getItem(CAMPAIGN_KEY);
    if (saved !== null) return JSON.parse(saved) as Properties;
    if (Object.keys(incoming).length) {
      browser.localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(incoming));
    }
  } catch {
    // 瀏覽器可能停用儲存空間。仍可保留這次載入的入口資料。
  }
  return incoming;
}

function isInternal(browser: Window, url: URL): boolean {
  const requested = url.searchParams.get("_int") === "1";
  try {
    if (requested) browser.localStorage.setItem(INTERNAL_KEY, "1");
    return requested || browser.localStorage.getItem(INTERNAL_KEY) === "1";
  } catch {
    return requested;
  }
}

function platformFor(url: URL): string | undefined {
  if (url.protocol !== "https:" && url.protocol !== "http:") return;
  const hostname = url.hostname.replace(/^www\./, "");
  if (["youtube.com", "m.youtube.com", "youtu.be"].includes(hostname)) return "youtube";
  if (hostname === "podcasts.apple.com") return "apple";
  if (hostname === "soundon.fm" || hostname.endsWith(".soundon.fm")) return "soundon";
  if (
    hostname === "open.spotify.com" &&
    (/^\/(?:show|episode)\//.test(url.pathname) || /^\/search\/.+\/podcasts\/?$/.test(url.pathname))
  ) {
    return "spotify";
  }
}

type Subscribe = (onNavigate: () => void) => () => void;
type TrackingClient = Pick<PostHogClient, "capture" | "register">;

export function startAnalytics(
  options: { key?: string; host?: string },
  browser: Window | undefined,
  subscribe: Subscribe,
  sdkLoader = loadPostHog,
): () => void {
  const key = options.key?.trim();
  if (!key || !browser) return () => {};

  const entry = new URL(browser.location.href);
  const utm = firstTouch(browser, entry);
  const internal = isInternal(browser, entry);
  const pending: ((client: TrackingClient) => unknown)[] = [];
  let ready: PostHogClient | undefined;
  let active = true;

  function send(action: (client: TrackingClient) => unknown) {
    if (ready) action(ready);
    else if (pending.length < MAX_PENDING_ACTIONS) pending.push(action);
  }

  const stop = trackBrowser(
    browser,
    subscribe,
    {
      capture: (event, properties) => send((client) => client.capture(event, properties)),
      register: (properties) => send((client) => client.register(properties)),
    },
    utm,
    internal,
    entry,
  );
  function dispose() {
    if (!active) return;
    active = false;
    pending.length = 0;
    stop();
  }

  async function initialize(browser: Window, key: string) {
    try {
      const client = await sdkLoader(browser);
      if (!active) return;
      if (!client) {
        dispose();
        return;
      }
      client.init(key, {
        api_host: options.host?.trim() || DEFAULT_POSTHOG_HOST,
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_flags: true,
        disable_external_dependency_loading: true,
        save_campaign_params: false,
        person_profiles: "identified_only",
      });
      browser.posthog = client;
      ready = client;
      for (const action of pending.splice(0)) action(client);
    } catch {
      // 追蹤載入失敗時，閱讀與導航仍照常運作。
      dispose();
    }
  }
  void initialize(browser, key);
  return dispose;
}

function trackBrowser(
  browser: Window,
  subscribe: Subscribe,
  client: TrackingClient,
  utm: Properties,
  entryInternal: boolean,
  entry: URL,
): () => void {
  let currentPath: string | undefined;
  let timer: number | undefined;
  let enoughTime = false;
  let enoughScroll = false;
  let engaged = false;
  let internal = entryInternal;
  const { document } = browser;

  function evaluateEngagement() {
    if (engaged || !currentPath?.startsWith("/blog/posts/")) return;
    const body = document.querySelector<HTMLElement>("[data-analytics-article]");
    const slug = body?.dataset.analyticsArticle;
    if (!body || !slug) return;
    const rect = body.getBoundingClientRect();
    const scrollDistance = rect.height - browser.innerHeight;
    const halfway = scrollDistance > 0 ? -rect.top >= scrollDistance / 2 : rect.top <= 0;
    if (rect.height > 0 && browser.scrollY > 0 && halfway) {
      enoughScroll = true;
    }
    if (enoughTime && enoughScroll) {
      engaged = true;
      client.capture("article_engaged", { ...utm, slug });
    }
  }

  function onNavigate(url = new URL(browser.location.href)) {
    if (isInternal(browser, url) && !internal) {
      internal = true;
      client.register({ is_internal: true });
    }
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (path === currentPath) return;
    currentPath = path;
    browser.clearTimeout(timer);
    enoughTime = enoughScroll = engaged = false;
    client.capture("$pageview", { ...utm, $current_url: url.href });
    if (path.startsWith("/blog/posts/")) {
      timer = browser.setTimeout(() => {
        enoughTime = true;
        evaluateEngagement();
      }, ENGAGEMENT_MS);
    }
  }

  function onClick(event: MouseEvent) {
    const target = event.target as Element | null;
    const link = target?.closest?.<HTMLAnchorElement>("a[href]");
    if (!link) return;
    const url = new URL(link.href, browser.location.href);
    const platform = platformFor(url);
    if (!platform) return;
    const placement = link.dataset.location || link.closest("section[id]")?.id;
    client.capture("platform_clicked", {
      ...utm,
      platform,
      location: placement || browser.location.pathname,
      href: url.href,
    });
  }

  if (Object.keys(utm).length) client.register(utm);
  if (internal) client.register({ is_internal: true });
  onNavigate(entry);
  const unsubscribe = subscribe(() => onNavigate());
  browser.addEventListener("scroll", evaluateEngagement, { passive: true });
  document.addEventListener("click", onClick, { capture: true, passive: true });
  return () => {
    unsubscribe();
    browser.clearTimeout(timer);
    browser.removeEventListener("scroll", evaluateEngagement);
    document.removeEventListener("click", onClick, true);
  };
}
