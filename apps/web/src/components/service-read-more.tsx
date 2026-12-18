import Link from "next/link";
import { ContentCard } from "@/components/content-card";
import { contentTopicHref, getContentPosts } from "@/lib/content-api";
import "@/styles/blog/blog.scss";

/**
 * «Почитати» внизу сервісної сторінки: 3 статті з теми блогу, яка стосується
 * інструмента (якщо в темі менше — добираємо найновішими). Немає статей — блоку немає.
 */
export async function ServiceReadMore({ topic }: { topic: string }) {
  const [sameTopic, latest] = await Promise.all([
    getContentPosts({ topic, limit: 3 }),
    getContentPosts({ limit: 6 }),
  ]);
  const posts = [...sameTopic.items, ...latest.items]
    .filter((post, index, all) => all.findIndex((p) => p.id === post.id) === index)
    .slice(0, 3);
  if (!posts.length) return null;

  return (
    <section className="fata-service-other service-read-more">
      <div className="fata-service-shell">
        <div className="blog-related-head">
          <h2 className="fata-service-other__title">
            Почитати
          </h2>
          <Link href={contentTopicHref({ slug: topic })}>
            Усі статті теми <span aria-hidden>&gt;</span>
          </Link>
        </div>
        <div className="blog-grid">
          {posts.map((post) => (
            <ContentCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </section>
  );
}
