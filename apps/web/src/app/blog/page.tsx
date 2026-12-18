import type { Metadata } from "next";
import Link from "next/link";
import {
  contentTopicHref,
  getContentCities,
  getContentPosts,
  getContentTopics,
} from "@/lib/content-api";
import { ContentCard } from "@/components/content-card";
import { ContentBlogHero } from "@/components/content-blog-hero";
import { BlogFaq } from "@/components/blog-article";
import { BLOG_HUB_FAQ, buildBlogHubJsonLd } from "@/lib/blog-hub";
import { serializeJsonLd } from "@/lib/service-json-ld";
import { DEFAULT_OG_IMAGE, noIndexRobots } from "@/lib/site";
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
    alternates: { canonical: "/blog" as string | undefined },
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
      alternates: { canonical: undefined },
      robots: noIndexRobots,
    };
  }
  if (page > 1) {
    return {
      ...base,
      title: `Блог про підготовку до весілля — сторінка ${page}`,
      alternates: { canonical: undefined },
      robots: noIndexRobots,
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
      {Array.from({ length: totalPages }, (_, i) => i + 1)
        .slice(0, 8)
        .map((n) => (
          <Link key={n} href={href(n)} className={n === page ? "is-on" : undefined}>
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
  // Вступ, теми, FAQ і JSON-LD — лише на чистій першій сторінці; решта noindex.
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
                faq: BLOG_HUB_FAQ,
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
        {isHub ? (
          <>
            <section className="blog-prose blog-topic-guide">
              <h2>Як спланувати весілля самостійно: з чого почати</h2>
              <p>
                Підготовка до весілля здається хаосом, поки не розкласти її в
                правильному порядку. Спершу — чотири рішення: формат свята,
                стеля бюджету, орієнтовна кількість гостей і вікно дати. Далі
                бронюєте те, що блокує календар (зал, фотограф, ведучий), потім
                те, що залежить від кількості гостей (меню, розсадка,
                запрошення), і лише наостанок деталі. Покроково цей шлях
                розібрано в статті{" "}
                <Link href="/blog/yak-orhanizuvaty-vesillya">
                  як організувати весілля самостійно
                </Link>{" "}
                і в{" "}
                <Link href="/blog/pidhotovka-do-vesillya-chek-lyst">
                  чек листі підготовки по місяцях
                </Link>
                .
              </p>
              <p>
                У блозі fata.studio — лише практичні речі для пар в Україні:
                скільки коштує весілля і як скласти бюджет, як зібрати список
                гостей і розсадити їх без образ, що написати в запрошенні та як
                розписати таймінг весільного дня. Кожна стаття закінчується
                інструментом, у якому пораду можна одразу застосувати:{" "}
                <Link href="/vesilnyy-plan">весільний планер</Link>,{" "}
                <Link href="/vesilnyy-byudzhet">бюджет весілля</Link>,{" "}
                <Link href="/spysok-gostey">список гостей</Link>,{" "}
                <Link href="/rozsadka-gostey">розсадка гостей</Link>,{" "}
                <Link href="/vesilnyy-sayt">онлайн-запрошення</Link> і{" "}
                <Link href="/plan-dnya">план весільного дня</Link>.
              </p>
              {topics.length ? (
                <>
                  <h2>Теми блогу</h2>
                  <ul>
                    {topics.map((topic) => (
                      <li key={topic.id}>
                        <Link href={contentTopicHref(topic)}>{topic.name}</Link>
                        {topic.description ? ` — ${topic.description}` : null}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
            <BlogFaq items={BLOG_HUB_FAQ} />
          </>
        ) : null}
      </div>
      <section className="blog-cta">
        <h2>З fata.studio ці речі простіше зробити, ніж просто прочитати</h2>
        <Link href="/register">Розпочати безкоштовно</Link>
      </section>
    </div>
  );
}
