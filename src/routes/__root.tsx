import { PlaybackProvider } from "@/components/enian/Playback";
import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { ArrowRight } from "lucide-react";
import TopNav from "@/components/enian/TopNav";
import { FooterBar } from "@/components/enian/primitives";
import { BTN_PRIMARY, BTN_SECONDARY, CONTAINER } from "@/lib/enian/ui";
import { cn } from "@/lib/utils";
import AnalyticsMount from "@/lib/analytics/AnalyticsMount";

import appCss from "../styles.css?url";

// TODO(host): 品牌名寫法待定案；目前採規劃預設值，站內統一半形「E 人 I 碎念」（各平台上的名稱不動）。
const SITE_NAME = "E 人 I 碎念";

const applySecurityHeaders = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("strict-transport-security", "max-age=31536000; includeSubDomains; preload");
  setResponseHeader("x-content-type-options", "nosniff");
  setResponseHeader("x-frame-options", "SAMEORIGIN");
  setResponseHeader("referrer-policy", "strict-origin-when-cross-origin");
  setResponseHeader(
    "permissions-policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  );
  return null;
});

function NotFoundComponent() {
  return (
    <>
      <TopNav />
      <main id="main" className="min-h-[70vh] bg-background text-foreground">
        <div className={cn(CONTAINER, "py-16 lg:py-24")}>
          <p className="text-sm font-medium tabular-nums text-muted-foreground">404</p>
          <h1 className="mt-3 text-[28px] font-semibold leading-[1.3] lg:text-[36px]">
            找不到這個頁面
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
            網址可能打錯了，或這個頁面已經搬移。
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/" className={BTN_PRIMARY}>
              回到首頁
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/blog" className={BTN_SECONDARY}>
              看每日碎念
            </Link>
          </div>
        </div>
      </main>
      <footer className="bg-background">
        <FooterBar>
          <Link to="/" className="transition-colors duration-200 hover:text-foreground">
            回到首頁
          </Link>
        </FooterBar>
      </footer>
    </>
  );
}

export const Route = createRootRoute({
  beforeLoad: async () => {
    if (typeof window === "undefined") {
      try {
        await applySecurityHeaders();
      } catch {
        // 預渲染或非標準請求環境可能無 response context，略過標頭設定
      }
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: SITE_NAME },
      { name: "description", content: "一個有點宅、很愛講、但認真生活的 Podcast" },
      { property: "og:title", content: SITE_NAME },
      { property: "og:description", content: "一個有點宅、很愛講、但認真生活的 Podcast" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: SITE_NAME },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE_NAME },
      { name: "twitter:description", content: "一個有點宅、很愛講、但認真生活的 Podcast" },
      { name: "theme-color", content: "#121214" },
      { name: "google-site-verification", content: "Nd33MaCJb1v-7srB1kINB7F_K8sR5FAANzZZni4hE3s" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "icon", type: "image/svg+xml", href: "/mark.svg" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

const TRACKING_SCRIPT = `(function(){
  window.dataLayer = window.dataLayer || [];
  function track(name, payload){ try { window.dataLayer.push(Object.assign({event:name}, payload||{})); } catch(e){} }
  document.addEventListener('click', function(e){
    var el = e.target && (e.target.closest ? e.target.closest('[data-event]') : null);
    if(!el) return;
    var name = el.getAttribute('data-event');
    if(!name) return;
    var payload = {};
    for (var i=0; i<el.attributes.length; i++){
      var a = el.attributes[i];
      if (a.name.indexOf('data-') === 0 && a.name !== 'data-event'){
        payload[a.name.slice(5)] = a.value;
      }
    }
    if (el.tagName === 'A' && el.href) payload.href = el.href;
    track(name, payload);
  }, { passive: true });
})();`;

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW">
      <head>
        <HeadContent />
      </head>
      <body>
        <a href="#main" className="enian-skip-link">
          跳到主要內容
        </a>
        {children}
        <AnalyticsMount />
        <script dangerouslySetInnerHTML={{ __html: TRACKING_SCRIPT }} />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <PlaybackProvider>
      <Outlet />
    </PlaybackProvider>
  );
}
