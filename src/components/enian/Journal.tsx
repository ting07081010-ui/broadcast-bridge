import { Link } from "@tanstack/react-router";
import { TOPICS } from "@/lib/blog/topics";
import type { PostSummary } from "@/lib/blog/types";
import { CONTAINER, TEXT_LINK } from "@/lib/enian/ui";
export default function Journal({ posts }: { posts: PostSummary[] }) {
  const [lead, ...rest] = posts;
  return (
    <section className="journal">
      <div className={CONTAINER}>
        <div className="flex justify-between items-center mb-8 border-b border-current/30 pb-5">
          <h2 className="text-3xl md:text-4xl font-semibold">每日碎念</h2>
          <Link className={TEXT_LINK} to="/blog">
            全部文章 ↗
          </Link>
        </div>
        {lead && (
          <div className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:gap-16">
            <Link to="/blog/posts/$postId" params={{ postId: lead.path }} className="group">
              <span className="signal">
                {TOPICS[lead.topic].name} / {lead.date} / 約 {lead.readingMinutes} 分鐘
              </span>
              <h3 className="mt-4 text-2xl md:text-4xl leading-snug text-pretty group-hover:underline">
                {lead.title}
              </h3>
              <p className="mt-4 leading-loose line-clamp-3 text-current/80">{lead.excerpt}</p>
              <span className="inline-block mt-6 font-semibold border-b border-current pb-1">
                閱讀全文 →
              </span>
            </Link>
            <div>
              {rest.map((post) => (
                <Link
                  key={post.id}
                  className="block border-b border-current/20 pb-4 pt-4 first:pt-0 hover:underline"
                  to="/blog/posts/$postId"
                  params={{ postId: post.path }}
                >
                  <span className="signal">
                    {TOPICS[post.topic].name} / {post.date} / {post.readingMinutes} 分鐘
                  </span>
                  <h3 className="mt-1 text-lg">{post.title}</h3>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
