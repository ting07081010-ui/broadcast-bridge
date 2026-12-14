import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { TopicPage as TopicPageData } from "@/lib/blog/posts.functions";
import { TOPICS } from "@/lib/blog/topics";
import { TOPIC_SLUGS } from "@/lib/blog/types";
import { editorial } from "@/lib/blog/editorial";
import BlogShell, { BackToAllLink, EmptyState } from "./BlogShell";
import { PostDate, PostRows } from "./PostList";
import { FixtureBadge } from "./TopicTag";
import ListenAlong from "./ListenAlong";

export default function TopicPage({ data }: { data: TopicPageData }) {
  const { topic, posts } = data;
  const info = TOPICS[topic],
    note = editorial[topic];
  const pick = posts.find((p) => p.id === note.postId && p.source === "notion");
  const others = posts.filter((p) => p !== pick);
  const number = String(TOPIC_SLUGS.indexOf(topic) + 1).padStart(2, "0");
  return (
    <BlogShell section={topic}>
      <header className="column-intro">
        <img width="508" height="508" src={"/editions/" + topic + ".webp"} alt="" />
        <div>
          <p className="folio-label">每日碎念 / 專欄 {number}</p>
          <h1>{info.name}</h1>
          <p>{info.spirit}</p>
          {pick && <p>{note.intro}</p>}
          <Link to="/blog/archive" search={{ topic }} className="folio-link">
            搜尋{info.name}文章 <ArrowRight size={16} />
          </Link>
        </div>
      </header>
      <div className="column-pair">
        {pick && (
          <section className="column-pick">
            <p className="folio-label">本欄選讀</p>
            <h2>
              <Link to="/blog/posts/$postId" params={{ postId: pick.path }}>
                {pick.title}
              </Link>
            </h2>
            <p>
              <PostDate date={pick.date} /> · 約 {pick.readingMinutes} 分鐘{" "}
              <FixtureBadge source={pick.source} />
            </p>
            <Link to="/blog/posts/$postId" params={{ postId: pick.path }} className="folio-link">
              閱讀全文 <ArrowRight size={16} />
            </Link>
          </section>
        )}
        <ListenAlong topic={topic} />
      </div>
      {others.length > 0 && (
        <section>
          <h2 className="folio-subhead">近期文章</h2>
          <PostRows posts={others} showTopic={false} />
        </section>
      )}
      {!posts.length && (
        <EmptyState title="這個主題尚無文章" action={<BackToAllLink />}>
          「{info.name}」的第一篇文章發布後會出現在這裡。
        </EmptyState>
      )}
      <Link className="folio-link mt-8" to="/blog">
        瀏覽其他專欄 <ArrowRight size={16} />
      </Link>
    </BlogShell>
  );
}
