import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  contentHref,
  contentTopicHref,
  getContentCities,
  getContentPost,
  getContentPosts,
  getContentTopic,
  getContentTopics,
} from "@/lib/content-api";
import {
  absoluteUrl,
  BLOG_RSS_ALTERNATE,
  DEFAULT_OG_IMAGE,
  getSiteUrl,
  noIndexRobots,
  SITE_NAME,
  truncateMeta,
} from "@/lib/site";
import { renderEditorJsHtml } from "@/components/content-blocks";
import { ContentCard } from "@/components/content-card";
import { ContentBlogHero } from "@/components/content-blog-hero";
import { BlogArticle, BlogFaq } from "@/components/blog-article";
import { faqForPost } from "@/lib/blog-faq";
import { guideForTopic } from "@/lib/blog-topic-guides";
import { serializeJsonLd } from "@/lib/service-json-ld";
import {
  authorForPost,
  authorHref,
  authorId,
  authorJsonLd,
} from "@/lib/blog-authors";
import { countWords, readingMinutes } from "@/lib/reading-time";
import "@/styles/blog/blog.scss";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; city?: string }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getContentTopic(slug);
  if (topic) {
    const { q, city } = await searchParams;
    const isFiltered = Boolean(q || city);
    const guide = guideForTopic(topic.slug);
    const title = guide?.metaTitle ?? `${topic.name} — гайди з планування весілля`;
    const description =
      guide?.metaDescription ??
      (topic.description || `Статті про ${topic.name.toLowerCase()} на fata.studio.`);
    const path = contentTopicHref(topic);
    const image = absoluteUrl(topic.coverUrl);
    return {
      title,
      description,
      alternates: {
        canonical: isFiltered ? undefined : path,
        types: BLOG_RSS_ALTERNATE,
      },
      ...(isFiltered ? { robots: noIndexRobots } : {}),
      openGraph: {
        title,
        description,
        url: path,
        type: "website",
        ...(image ? { images: [{ url: image, alt: topic.name }] } : {}),
      },
    };
  }

  const post = await getContentPost(slug);
  if (!post) return { title: "Матеріал не знайдено" };

  const title = post.seoTitle || post.title;
  const description = truncateMeta(
    post.seoDescription || post.excerpt || post.title,
  );
  const path = contentHref(post);
  const image = absoluteUrl(post.ogImageUrl || post.coverUrl || DEFAULT_OG_IMAGE);

  const author = authorForPost(post.slug);

  return {
    title,
    description,
    alternates: { canonical: path, types: BLOG_RSS_ALTERNATE },
    authors: [{ name: author.name, url: authorHref(author) }],
    openGraph: {
      title,
      description,
      url: path,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt ?? undefined,
      authors: [absoluteUrl(authorHref(author)) ?? authorHref(author)],
      section: post.topic.name,
      ...(image ? { images: [{ url: image, alt: post.title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function BlogSlugPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const topic = await getContentTopic(slug);
  if (topic) {
    const { q, city } = await searchParams;
    const [topics, posts, cities] = await Promise.all([
      getContentTopics(),
      getContentPosts({ topic: slug, limit: 24, q, city }),
      getContentCities(),
    ]);

    // Вступ і FAQ — лише на чистій сторінці теми; з фільтрами вона noindex.
    const topicGuide = guideForTopic(topic.slug);
    const guide = q || city ? undefined : topicGuide;
    const jsonLd = guide ? topicJsonLd(topic, guide.faq) : null;

    return (
      <div className="blog-page">
        {jsonLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
          />
        ) : null}
        <div className="blog-shell">
          <ContentBlogHero
            topics={topics}
            cities={cities}
            activeSlug={topic.slug}
            q={q}
            city={city}
            kicker={topicGuide?.heroKicker}
            title={topicGuide?.heroTitle ?? topic.name}
            description={topic.description}
          />
          {guide ? (
            <section className="blog-prose blog-topic-guide">
              <h2>{guide.heading}</h2>
              {guide.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <p>
                {guide.tool.text}{" "}
                <Link href={guide.tool.href}>{guide.tool.label}</Link>.
              </p>
            </section>
          ) : null}
          <section>
            <div className="blog-grid">
              {posts.items.map((post) => (
                <ContentCard key={post.id} post={post} />
              ))}
            </div>
            {!posts.items.length ? (
              <p className="blog-empty">У цій темі ще немає публікацій.</p>
            ) : null}
          </section>
          {guide ? <BlogFaq items={guide.faq} /> : null}
        </div>
        <section className="blog-cta">
          <h2>З fata.studio ці речі простіше зробити, ніж просто прочитати</h2>
          <Link href="/register">Розпочати безкоштовно</Link>
        </section>
      </div>
    );
  }

  const post = await getContentPost(slug);
  if (!post) notFound();

  const html = renderEditorJsHtml(post.body);
  const [sameTopic, latest] = await Promise.all([
    getContentPosts({ topic: post.topic.slug, limit: 6 }),
    getContentPosts({ limit: 12 }),
  ]);
  // Спершу статті з тієї ж теми, якщо їх мало — добираємо найновішими
  const related = [...sameTopic.items, ...latest.items]
    .filter(
      (item, index, all) =>
        item.slug !== post.slug &&
        all.findIndex((other) => other.id === item.id) === index,
    )
    .slice(0, 3);

  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}${contentHref(post)}`;
  const absImage = absoluteUrl(post.ogImageUrl || post.coverUrl);
  const faq = faqForPost(post.slug);
  const author = authorForPost(post.slug);
  const words = countWords(html, ...faq.flatMap((item) => [item.q, item.a]));
  const minutes = readingMinutes(words);
  const orgId = `${siteUrl}/#organization`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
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
            name: post.topic.name,
            item: `${siteUrl}${contentTopicHref(post.topic)}`,
          },
          { "@type": "ListItem", position: 4, name: post.title, item: pageUrl },
        ],
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: post.seoTitle || post.title,
        inLanguage: "uk-UA",
        isPartOf: { "@id": `${siteUrl}/#website` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        ...(absImage
          ? { primaryImageOfPage: { "@id": `${pageUrl}#image` } }
          : {}),
      },
      ...(absImage
        ? [
            {
              "@type": "ImageObject",
              "@id": `${pageUrl}#image`,
              url: absImage,
              contentUrl: absImage,
              caption: post.title,
            },
          ]
        : []),
      {
        "@type": post.kind === "LANDING" ? "WebPage" : "BlogPosting",
        "@id": `${pageUrl}#article`,
        headline: post.title,
        description: post.seoDescription || post.excerpt,
        inLanguage: "uk-UA",
        datePublished: post.publishedAt,
        dateModified: post.updatedAt ?? post.publishedAt,
        mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
        isPartOf: { "@id": `${siteUrl}/blog#blog` },
        articleSection: post.topic.name,
        wordCount: words,
        timeRequired: `PT${minutes}M`,
        ...(absImage ? { image: { "@id": `${pageUrl}#image` } } : {}),
        author: { "@id": authorId(author) },
        publisher: { "@id": orgId },
      },
      authorJsonLd(author),
      {
        "@type": "Organization",
        "@id": orgId,
        name: SITE_NAME,
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/landing/logo-512.png`,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: SITE_NAME,
        url: siteUrl,
        inLanguage: "uk-UA",
        publisher: { "@id": orgId },
      },
      ...(faq.length
        ? [
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}#faq`,
              mainEntity: faq.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: { "@type": "Answer", text: item.a },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="blog-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <BlogArticle
        post={post}
        related={related}
        html={html}
        author={author}
        readingMinutes={minutes}
      />
      <section className="blog-cta">
        <h2>З fata.studio ці речі простіше зробити, ніж просто прочитати</h2>
        <Link href="/register">Розпочати безкоштовно</Link>
      </section>
    </div>
  );
}

/** JSON-LD сторінки теми: CollectionPage, хлібні крихти, FAQ. */
function topicJsonLd(
  topic: { name: string; slug: string },
  faq: ReadonlyArray<{ q: string; a: string }>,
) {
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}${contentTopicHref(topic)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        name: topic.name,
        url: pageUrl,
        inLanguage: "uk-UA",
        isPartOf: { "@id": `${siteUrl}/#website` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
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
          { "@type": "ListItem", position: 3, name: topic.name, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };
}
