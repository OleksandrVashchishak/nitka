import type { BlogFaqItem } from "@/lib/blog-faq";
import {
  contentHref,
  contentTopicHref,
  type ContentPost,
  type ContentTopic,
} from "@/lib/content-api";
import { absoluteUrl, getSiteUrl, SITE_NAME } from "@/lib/site";

/** FAQ головної сторінки блогу (`/blog`). Не повторює FAQ тем і статей. */
export const BLOG_HUB_FAQ: BlogFaqItem[] = [
  {
    q: "З якої статті почати, якщо ви щойно заручились?",
    a: "Зі статті «Як організувати весілля самостійно»: там чотири перші рішення й порядок бронювань. Далі — чек лист підготовки по місяцях, а коли з’явиться орієнтир гостей, — статті про бюджет і список гостей.",
  },
  {
    q: "Про що пише блог fata.studio?",
    a: "Про практичну підготовку до весілля в Україні: планування й чек листи, бюджет і ціни, список гостей і розсадку, тексти та електронні запрошення, таймінг і план весільного дня. Без журналу про сукні й тренди.",
  },
  {
    q: "Чи можна вести підготовку за порадами з блогу в одному місці?",
    a: "Так. Кожна стаття веде на інструмент fata.studio: чек лист підготовки, бюджет, список гостей із відповідями, розсадку, сайт-запрошення й план дня. Планер безкоштовний, і його можна вести вдвох із партнером.",
  },
  {
    q: "Чи підходять поради для невеликого весілля?",
    a: "Так. Порядок підготовки однаковий для весілля на 20 і на 150 гостей, змінюється лише обсяг. Для камерного свята є окрема стаття про те, як організувати невелике весілля недорого.",
  },
];

/** JSON-LD для `/blog`: CollectionPage + Blog зі списком статей, хлібні крихти, FAQ. */
export function buildBlogHubJsonLd({
  posts,
  topics,
  faq,
}: {
  posts: ContentPost[];
  topics: ContentTopic[];
  faq: ReadonlyArray<BlogFaqItem>;
}) {
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/blog`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        name: "Блог про підготовку до весілля",
        url: pageUrl,
        inLanguage: "uk-UA",
        isPartOf: { "@id": `${siteUrl}/#website` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#blog` },
        hasPart: topics.map((topic) => ({
          "@type": "CollectionPage",
          name: topic.name,
          url: `${siteUrl}${contentTopicHref(topic)}`,
        })),
      },
      {
        "@type": "Blog",
        "@id": `${pageUrl}#blog`,
        name: `Блог ${SITE_NAME}`,
        url: pageUrl,
        inLanguage: "uk-UA",
        publisher: { "@type": "Organization", name: SITE_NAME, url: siteUrl },
        blogPost: posts.map((post) => {
          const image = absoluteUrl(post.coverUrl);
          return {
            "@type": "BlogPosting",
            headline: post.title,
            url: `${siteUrl}${contentHref(post)}`,
            ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
            dateModified: post.updatedAt,
            ...(image ? { image } : {}),
          };
        }),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Головна", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Блог", item: pageUrl },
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
