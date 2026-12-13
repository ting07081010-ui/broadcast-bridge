import assert from "node:assert/strict";
import { test } from "node:test";
import { startAnalytics } from "./analytics.ts";
import type { PostHogClient, PostHogOptions, Properties } from "./posthog.ts";

function harness(href: string, storage = new Map<string, string>()) {
  const location = new URL(href);
  const timers = new Map<number, () => void>();
  let timerId = 0;
  const events: { name: string; properties: Properties }[] = [];
  const registrations: Properties[] = [];
  const inits: { key: string; options: PostHogOptions }[] = [];
  const durations: number[] = [];
  let loads = 0;
  let onNavigate: (() => void) | undefined;
  let click: ((event: MouseEvent) => void) | undefined;
  let scroll: (() => void) | undefined;
  let bodyTop = 300;
  const model = {
    location,
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    document: {
      addEventListener: (_event: string, handler: (event: MouseEvent) => void) => {
        click = handler;
      },
      removeEventListener: () => {
        click = undefined;
      },
      querySelector: () =>
        location.pathname.startsWith("/blog/posts/")
          ? {
              dataset: { analyticsArticle: location.pathname.split("/").at(-1) },
              getBoundingClientRect: () => ({ top: bodyTop, height: 2400 }),
            }
          : null,
    },
    setTimeout(callback: () => void, delay: number) {
      durations.push(delay);
      timers.set(++timerId, callback);
      return timerId;
    },
    clearTimeout: (id: number) => timers.delete(id),
    addEventListener: (_name: string, handler: () => void) => {
      scroll = handler;
    },
    removeEventListener: () => {
      scroll = undefined;
    },
    scrollY: 0,
    innerHeight: 800,
  };
  const browser = model as unknown as Window;
  const client: PostHogClient = {
    init: (key, options) => inits.push({ key, options }),
    capture: (name, properties) => events.push({ name, properties }),
    register: (properties) => registrations.push(properties),
    setInternalOrTestUser: () => {},
  };
  const subscribe = (handler: () => void) => {
    onNavigate = handler;
    return () => {
      onNavigate = undefined;
    };
  };
  async function load() {
    loads++;
    return client;
  }
  return {
    browser,
    client,
    events,
    inits,
    registrations,
    storage,
    durations,
    get loads() {
      return loads;
    },
    start: (options: { key?: string; host?: string }, isBrowser = true, sdkLoader = load) =>
      startAnalytics(options, isBrowser ? browser : undefined, subscribe, sdkLoader),
    navigate: (href: string) => {
      location.href = href;
      onNavigate?.();
    },
    scrollTo: (top: number) => {
      bodyTop = top;
      model.scrollY = 300 - top;
      scroll?.();
    },
    finishTimers: () => {
      const ready = [...timers.values()];
      timers.clear();
      ready.forEach((callback) => callback());
    },
    click: (href: string, placement?: string) =>
      click?.({
        target: {
          closest: () => ({ href, dataset: { location: placement }, closest: () => null }),
        },
      } as unknown as MouseEvent),
  };
}

test("沒有 key 或在 SSR 時不載入 SDK、不寫旗標、不發事件", async () => {
  const h = harness("https://emting.life/?_int=1&utm_source=newsletter");
  h.start({ key: " " });
  h.start({ key: "mock-key" }, false);
  await Promise.resolve();
  assert.equal(h.loads, 0);
  assert.equal(h.storage.size, 0);
  assert.equal(h.browser.posthog, undefined);
  assert.deepEqual(h.events, []);
});

test("有 key 時初始化必要參數，初次與 SPA 切頁各一筆 pageview", async () => {
  const h = harness("https://emting.life/?_int=1");
  const stop = h.start({ key: "mock-key", host: " https://analytics.example.test " });
  await Promise.resolve();
  assert.equal(h.browser.posthog, h.client);
  assert.deepEqual(h.inits, [
    {
      key: "mock-key",
      options: {
        api_host: "https://analytics.example.test",
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_flags: true,
        disable_external_dependency_loading: true,
        save_campaign_params: false,
        person_profiles: "identified_only",
      },
    },
  ]);
  assert.ok([...h.storage.values()].includes("1"));
  assert.deepEqual(h.registrations, [{ is_internal: true }]);
  h.navigate("https://emting.life/#tune-in");
  h.navigate("https://emting.life/blog");
  h.navigate("https://emting.life/blog/?q=example");
  h.navigate("https://emting.life/");
  stop();
  h.navigate("https://emting.life/blog");
  assert.deepEqual(
    h.events.map(({ name }) => name),
    ["$pageview", "$pageview", "$pageview"],
  );
});

test("first-touch UTM 跨 SPA 及下一次載入保留，後續來源不覆寫", async () => {
  const first = harness("https://emting.life/?utm_source=first&utm_custom=edition");
  first.start({ key: "mock-key" });
  await Promise.resolve();
  first.navigate("https://emting.life/blog?utm_source=second&utm_medium=feed");
  const later = harness("https://emting.life/?utm_source=third", first.storage);
  later.start({ key: "mock-key" });
  await Promise.resolve();
  assert.equal(later.inits[0].options.api_host, "https://us.i.posthog.com");
  assert.deepEqual(later.registrations, [{ utm_source: "first", utm_custom: "edition" }]);
  for (const { properties } of [...first.events, ...later.events]) {
    assert.equal(properties.utm_source, "first");
    assert.equal(properties.utm_custom, "edition");
    assert.equal(properties.utm_medium, undefined);
  }
});

test("SDK 載入期間的 SPA 切頁會依原順序送出", async () => {
  const h = harness("https://emting.life/");
  let release!: (client: PostHogClient) => void;
  const waiting = new Promise<PostHogClient>((resolve) => {
    release = resolve;
  });
  h.start({ key: "mock-key" }, true, () => waiting);
  h.navigate("https://emting.life/blog");
  h.navigate("https://emting.life/blog#latest");
  h.navigate("https://emting.life/podcast-recommendations");
  assert.equal(h.events.length, 0);
  release(h.client);
  await waiting;
  assert.deepEqual(
    h.events.map(({ properties }) => properties.$current_url),
    [
      "https://emting.life/",
      "https://emting.life/blog",
      "https://emting.life/podcast-recommendations",
    ],
  );
});

test("文章停留滿 30 秒且捲動達 50% 後只發一次，離開清除計時", async () => {
  const h = harness("https://emting.life/blog/posts/first");
  h.start({ key: "mock-key" });
  await Promise.resolve();
  const engaged = () => h.events.filter((event) => event.name === "article_engaged");
  h.scrollTo(-800);
  assert.equal(engaged().length, 0);
  h.scrollTo(0);
  h.finishTimers();
  h.scrollTo(-1200);
  assert.deepEqual(engaged(), [{ name: "article_engaged", properties: { slug: "first" } }]);
  h.navigate("https://emting.life/blog/posts/second");
  h.scrollTo(-799);
  h.finishTimers();
  assert.equal(engaged().length, 1);
  h.scrollTo(-800);
  h.scrollTo(-900);
  assert.equal(engaged().length, 2);
  h.navigate("https://emting.life/blog/posts/third");
  h.navigate("https://emting.life/blog");
  h.finishTimers();
  assert.equal(engaged().length, 2);
  assert.deepEqual(h.durations, [30_000, 30_000, 30_000]);
});

test("只追蹤有效影音平台連結，送出 platform、location、href", async () => {
  const h = harness("https://emting.life/");
  h.start({ key: "mock-key" });
  await Promise.resolve();
  const youtube = "https://www.youtube.com/@Emmanuelovesharing";
  const podcast = "https://open.spotify.com/episode/example";
  h.click(youtube, "channel");
  h.click(podcast);
  h.click("https://open.spotify.com/track/example");
  h.click("https://youtube.com.example.test/");
  h.click("#tune-in");
  assert.deepEqual(
    h.events.filter((event) => event.name === "platform_clicked"),
    [
      {
        name: "platform_clicked",
        properties: { platform: "youtube", location: "channel", href: youtube },
      },
      {
        name: "platform_clicked",
        properties: { platform: "spotify", location: "/", href: podcast },
      },
    ],
  );
});
