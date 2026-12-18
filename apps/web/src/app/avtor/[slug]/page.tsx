import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllContentPosts } from "@/lib/content-api";
import { ContentCard } from "@/components/content-card";
import {
  authorForPost,
  authorHref,
  authorJsonLd,
  BLOG_AUTHORS,
} from "@/lib/blog-authors";
import { serializeJsonLd } from "@/lib/service-json-ld";
import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/site";
import "@/styles/blog/blog.scss";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(BLOG_AUTHORS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const author = BLOG_AUTHORS[slug];
  if (!author) return { title: "Автора не знайдено" };
  const title = `${author.name} — автор блогу про весілля`;
  const path = authorHref(author);
  return {
    title,
    description: author.bio,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: author.bio,
      url: path,
      type: "profile",
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;
  const author = BLOG_AUTHORS[slug];
  if (!author) notFound();

  const posts = (await getAllContentPosts()).filter(
    (post) => authorForPost(post.slug).slug === author.slug,
  );

  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}${authorHref(author)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${author.name} — автор блогу fata.studio`,
        inLanguage: "uk-UA",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@id": `${pageUrl}#person` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      authorJsonLd(author),
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Головна", item: siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Блог",
            item: `${siteUrl}/blog`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: author.name,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="blog-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="blog-shell">
        <nav className="blog-crumbs" aria-label="Хлібні крихти">
          <Link href="/">Головна</Link>
          <span>/</span>
          <Link href="/blog">Блог</Link>
          <span>/</span>
          <span className="is-current">{author.name}</span>
        </nav>
        <header className="blog-hero">
          <h1>
            <span className="blog-kicker">{author.name}</span>{" "}
            <span className="blog-title">{author.role}</span>
          </h1>
          <p className="blog-lead">{author.bio}</p>
        </header>
        <section className="blog-prose blog-topic-guide">
          <h2>Про що пише</h2>
          <p>{author.topics.join(", ")}.</p>
        </section>
        <section className="blog-related">
          <div className="blog-related-head">
            <h2>Статті автора</h2>
            <Link href="/blog">
              Усі статті <span aria-hidden>&gt;</span>
            </Link>
          </div>
          <div className="blog-grid">
            {posts.map((post) => (
              <ContentCard key={post.id} post={post} />
            ))}
          </div>
          {!posts.length ? (
            <p className="blog-empty">Статті скоро з’являться.</p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
