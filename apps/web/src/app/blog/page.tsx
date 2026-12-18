import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getContentCities,
  getContentPosts,
  getContentTopics,
} from "@/lib/content-api";
import { ContentCard } from "@/components/content-card";
import { ContentBlogHero } from "@/components/content-blog-hero";
import { buildBlogHubJsonLd } from "@/lib/blog-hub";
import { serializeJsonLd } from "@/lib/service-json-ld";
import {
  BLOG_RSS_ALTERNATE,
  DEFAULT_OG_IMAGE,
  noIndexRobots,
} from "@/lib/site";
import { Prefooter } from "@/components/landing/prefooter/Prefooter";
import "@/styles/blog/blog.scss";

type Props = {
  searchParams: Promise<{ page?: string; q?: string; city?: string }>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { page: pageRaw, q, city } = await searchParams;
  const page = Math.max(1, Number(pageRaw) || 1);
  const base = {
    title: "Блог про підготовку до весілля: гайди й чек листи",
    description:
      "Як спланувати весілля без хаосу: чек лист підготовки, бюджет і ціни, список гостей і розсадка, запрошення й таймінг дня — практичні гайди для пар в Україні.",
    alternates: {
      canonical: "/blog" as string | undefined,
      types: BLOG_RSS_ALTERNATE,
    },
    openGraph: {
      title: "Блог про підготовку до весілля: гайди й чек листи",
      description:
        "Практичні гайди: чек лист підготовки, бюджет, гості, запрошення і план дня.",
      url: "/blog",
      type: "website" as const,
      images: [DEFAULT_OG_IMAGE],
    },
  };
  if (q || city) {
    return {
      ...base,
      alternates: { canonical: undefined, types: BLOG_RSS_ALTERNATE },
      robots: noIndexRobots,
    };
  }
  if (page > 1) {
    // Сторінки пагінації індексуються з canonical на себе: так Google
    // доходить до старіших статей не лише через sitemap.
    return {
      ...base,
      title: `Блог про підготовку до весілля — сторінка ${page}`,
      alternates: {
        canonical: `/blog?page=${page}`,
        types: BLOG_RSS_ALTERNATE,
      },
      openGraph: { ...base.openGraph, url: `/blog?page=${page}` },
    };
  }
  return base;
}

function Pagination({
  page,
  totalPages,
  q,
}: {
  page: number;
  totalPages: number;
  q?: string;
}) {
  if (totalPages <= 1) return null;
  const href = (n: number) => {
    const params = new URLSearchParams();
    if (n > 1) params.set("page", String(n));
    if (q) params.set("q", q);
    const qs = params.toString();
    return qs ? `/blog?${qs}` : "/blog";
  };

  return (
    <nav aria-label="Пагінація" className="blog-pages">
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
        <Link
          key={n}
          href={href(n)}
          className={n === page ? "is-on" : undefined}
        >
          {n}
        </Link>
      ))}
    </nav>
  );
}

export default async function BlogHubPage({ searchParams }: Props) {
  const { page: pageRaw, q, city } = await searchParams;
  const page = Math.max(1, Number(pageRaw) || 1);
  const limit = 12;

  const [topics, latest, cities] = await Promise.all([
    getContentTopics(),
    getContentPosts({ limit, page, q, city }),
    getContentCities(),
  ]);

  const totalPages = Math.max(1, Math.ceil(latest.total / limit));
  // Порожня сторінка за межами пагінації — 404, а не індексований порожняк
  if (page > totalPages) notFound();
  // JSON-LD — лише на чистій першій сторінці.
  const isHub = !q && !city && page === 1;

  return (
    <div className="blog-page">
      {isHub ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(
              buildBlogHubJsonLd({
                posts: latest.items,
                topics,
              }),
            ),
          }}
        />
      ) : null}
      <div className="blog-shell">
        <ContentBlogHero
          topics={topics}
          cities={cities}
          q={q}
          city={city}
          title="без хаосу: гайди з підготовки"
        />
        <section>
          <h2 className="sr-only">Статті про підготовку до весілля</h2>
          <div className="blog-grid">
            {latest.items.map((post) => (
              <ContentCard key={post.id} post={post} />
            ))}
          </div>
          {!latest.items.length ? (
            <p className="blog-empty">Нічого не знайшли за цим запитом.</p>
          ) : null}
          <Pagination page={page} totalPages={totalPages} q={q} />
        </section>
      </div>
      <Prefooter still />
    </div>
  );
}
