import {
  contentHref,
  contentTopicHref,
  type ContentPost,
  type ContentTopic,
} from "@/lib/content-api";
import { absoluteUrl, getSiteUrl, SITE_NAME } from "@/lib/site";

/** JSON-LD для `/blog`: CollectionPage + Blog зі списком статей, хлібні крихти. */
export function buildBlogHubJsonLd({
  posts,
  topics,
}: {
  posts: ContentPost[];
  topics: ContentTopic[];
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
    ],
  };
}
