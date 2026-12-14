import { podcastMeta } from "@/lib/enian/share";
import { createFileRoute } from "@tanstack/react-router";
import { getArchive } from "@/lib/enian/episodes.functions";
import { TOPIC_SLUGS, type TopicSlug } from "@/lib/blog/types";
import { Archive } from "@/components/enian/Archive";
export const Route = createFileRoute("/episodes/")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { topic?: TopicSlug; q?: string; view?: string } => ({
    topic: TOPIC_SLUGS.find((k) => k === s.topic),
    q: typeof s.q === "string" ? s.q.slice(0, 100) : undefined,
    view: ["favorite", "later", "resume"].includes(String(s.view)) ? String(s.view) : undefined,
  }),
  staleTime: 60_000,
  loader: () => getArchive(),
  head: () => ({
    meta: podcastMeta(
      "收聽節目｜E 人 I 碎念",
      "搜尋大 E 的 Podcast，從科技資安、家庭、信仰到工作與日常。",
      "https://emting.life/episodes",
    ),
    links: [{ rel: "canonical", href: "https://emting.life/episodes" }],
  }),
  component: ArchiveRoute,
});
function ArchiveRoute() {
  return (
    <Archive
      {...Route.useLoaderData()}
      filters={Route.useSearch()}
      navigate={Route.useNavigate()}
    />
  );
}
