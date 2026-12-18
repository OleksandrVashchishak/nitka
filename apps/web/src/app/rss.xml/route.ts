import { authorForPost } from "@/lib/blog-authors";
import { contentHref, getAllContentPosts } from "@/lib/content-api";
import { absoluteUrl, getSiteUrl, SITE_NAME } from "@/lib/site";

/** Не валити збірку, якщо API повільне чи лежить. */
export const dynamic = "force-dynamic";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** RSS-стрічка блогу: агрегатори, читалки, Google Discover. */
export async function GET() {
  const siteUrl = getSiteUrl();
  const posts = (await getAllContentPosts().catch(() => [])).slice(0, 50);
  const lastBuild = posts.reduce<Date | null>((latest, post) => {
    const date = new Date(post.updatedAt);
    return !latest || date > latest ? date : latest;
  }, null);

  const items = posts
    .map((post) => {
      const url = `${siteUrl}${contentHref(post)}`;
      const image = absoluteUrl(post.ogImageUrl || post.coverUrl);
      const date = new Date(post.publishedAt || post.createdAt);
      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <pubDate>${date.toUTCString()}</pubDate>`,
        `      <dc:creator>${escapeXml(authorForPost(post.slug).name)}</dc:creator>`,
        `      <category>${escapeXml(post.topic.name)}</category>`,
        `      <description>${escapeXml(post.seoDescription || post.excerpt || post.title)}</description>`,
        image
          ? `      <media:content url="${escapeXml(image)}" medium="image" />`
          : "",
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Блог ${SITE_NAME}: підготовка до весілля</title>
    <link>${siteUrl}/blog</link>
    <description>Практичні гайди для пар в Україні: чек лист підготовки, бюджет, гості, запрошення і план дня.</description>
    <language>uk</language>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />${
      lastBuild
        ? `\n    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>`
        : ""
    }
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600, s-maxage=600",
    },
  });
}
