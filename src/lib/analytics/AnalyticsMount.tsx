import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { startAnalytics } from "./analytics";

export default function AnalyticsMount() {
  const router = useRouter();

  useEffect(() => {
    const key = import.meta.env.VITE_POSTHOG_KEY?.trim();
    if (!key) return;
    return startAnalytics({ key, host: import.meta.env.VITE_POSTHOG_HOST }, window, (onNavigate) =>
      router.subscribe("onResolved", onNavigate),
    );
  }, [router]);

  return null;
}
