export const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

export type Properties = Record<string, string | boolean>;
export type PostHogOptions = {
  api_host: string;
  autocapture: false;
  capture_pageview: false;
  capture_pageleave: false;
  disable_session_recording: true;
  disable_surveys: true;
  advanced_disable_flags: true;
  disable_external_dependency_loading: true;
  save_campaign_params: false;
  person_profiles: "identified_only";
};

export type PostHogClient = {
  init: (key: string, options: PostHogOptions) => unknown;
  capture: (event: string, properties: Properties) => unknown;
  register: (properties: Properties) => unknown;
  setInternalOrTestUser: () => unknown;
};

declare global {
  interface Window {
    posthog?: PostHogClient;
  }
}

let sdk: Promise<typeof import("posthog-js")> | undefined;

/** 只在瀏覽器延後載入隨網站打包的 SDK。 */
export async function loadPostHog(browser: Window): Promise<PostHogClient | undefined> {
  if (typeof window === "undefined" || browser !== window) return;
  try {
    const { posthog } = await (sdk ??= import("posthog-js"));
    return posthog;
  } catch {
    return undefined;
  }
}
