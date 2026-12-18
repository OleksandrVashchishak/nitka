import Image from "next/image";
import Link from "next/link";
import type { ContentPost } from "@/lib/content-api";
import { contentTopicHref } from "@/lib/content-api";
import { ContentCard } from "@/components/content-card";
import { faqForPost, type BlogFaqItem } from "@/lib/blog-faq";
import { tocFromHtml } from "@/components/content-blocks";
import { authorHref, type BlogAuthor } from "@/lib/blog-authors";
import { readingTimeLabel } from "@/lib/reading-time";

const HERO =
  "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1600&q=80";

function articleDate(iso?: string | null) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(iso))
    .replace(/\s*р\.?$/i, "")
    .toUpperCase();
}

export function BlogArticle({
  post,
  related,
  html,
  author,
  readingMinutes,
}: {
  post: ContentPost;
  related: ContentPost[];
  html?: string;
  author: BlogAuthor;
  readingMinutes: number;
}) {
  const date = articleDate(post.publishedAt);
  const hero = post.coverUrl || HERO;
  const tags = [post.topic.name].filter(Boolean);
  const faq = faqForPost(post.slug);
  const toc = html ? tocFromHtml(html) : [];
  if (faq.length) {
    toc.push({ id: "chasti-pytannya", text: "Часті питання" });
  }

  return (
    <article className="blog-article">
      <div className="blog-article-head">
        <div className="blog-article-top">
          <nav className="blog-crumbs" aria-label="Хлібні крихти">
            <Link href="/">Головна</Link>
            <span>/</span>
            <Link href="/blog">Блог</Link>
            <span>/</span>
            <Link href={contentTopicHref(post.topic)}>{post.topic.name}</Link>
            <span>/</span>
            <span className="is-current">{post.title}</span>
          </nav>
          {tags.length ? (
            <p className="blog-article-cats">
              {tags.map((tag, index) => (
                <span key={tag}>
                  {index > 0 ? <span className="sep">|</span> : null}
                  {tag}
                </span>
              ))}
            </p>
          ) : null}
        </div>

        <h1 className="blog-article-title">{post.title}</h1>
        <p className="blog-article-date">
          <Link href={authorHref(author)} rel="author">
            {author.name}
          </Link>
          <span className="sep">|</span>
          {date ? (
            <time dateTime={post.publishedAt ?? undefined}>{date}</time>
          ) : null}
          {date ? <span className="sep">|</span> : null}
          <span>{readingTimeLabel(readingMinutes)}</span>
        </p>
      </div>

      <div className="blog-article-hero">
        <Image
          src={hero}
          alt={post.title}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 767px) 358px, 1240px"
        />
      </div>

      {toc.length ? (
        <nav className="blog-toc" aria-label="Зміст статті">
          <p className="blog-toc-label">У статті</p>
          <ol>
            {toc.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <div className="blog-prose">
        {html ? (
          <div dangerouslySetInnerHTML={{ __html: html }} />
        ) : post.excerpt ? (
          <p>{post.excerpt}</p>
        ) : null}
      </div>

      {faq.length ? <BlogFaq items={faq} /> : null}

      <BlogAuthorCard author={author} />

      {related.length ? (
        <section className="blog-related">
          <div className="blog-related-head">
            <h2>Схожі публікації</h2>
            <Link href="/blog">
              Усі статті <span aria-hidden>&gt;</span>
            </Link>
          </div>
          <div className="blog-grid">
            {related.map((item) => (
              <ContentCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}

export function BlogFaq({ items }: { items: BlogFaqItem[] }) {
  return (
    <section className="blog-faq" aria-labelledby="chasti-pytannya">
      <h2 id="chasti-pytannya" className="blog-heading">
        Часті питання
      </h2>
      <div className="blog-faq-list">
        {items.map((item) => (
          <details key={item.q} className="blog-faq-item">
            <summary>
              <span>{item.q}</span>
              <span className="blog-faq-mark" aria-hidden>
                +
              </span>
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function BlogAuthorCard({ author }: { author: BlogAuthor }) {
  return (
    <aside className="blog-author" aria-label="Автор статті">
      <span className="blog-author__avatar" aria-hidden>
        {author.initials}
      </span>
      <div className="blog-author__body">
        <p className="blog-author__label">Автор статті</p>
        <p className="blog-author__name">
          <Link href={authorHref(author)} rel="author">
            {author.name}
          </Link>
          <span className="blog-author__role">{author.role}</span>
        </p>
        <p className="blog-author__bio">{author.bio}</p>
      </div>
    </aside>
  );
}
