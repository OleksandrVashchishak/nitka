/** Публічний origin сайту для Metadata / sitemap / canonical. */
export function getSiteUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.NODE_ENV === "production"
      ? "https://fatastudio.com"
      : "http://localhost:3000");

  return raw.replace(/\/$/, "");
}

export const SITE_NAME = "fata.studio";

export const SITE_DESCRIPTION =
  "Платформа планування весілля: чекліст, бюджет, гості, запрошення та сайт пари.";

/** Дефолтна OG-картинка (файл-конвенція app/opengraph-image.jpg), для сторінок зі своїм openGraph. */
export const DEFAULT_OG_IMAGE = "/opengraph-image.jpg";

/** Metadata для кабінетів / адмінки — не індексувати. */
export const noIndexRobots = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
} as const;

/** Короткий опис для meta description / OG. */
export function truncateMeta(text: string, max = 155) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/** `<link rel="alternate">` на RSS блогу — для `alternates.types` у метаданих сторінок блогу. */
export const BLOG_RSS_ALTERNATE = {
  "application/rss+xml": [{ url: "/rss.xml", title: "Блог fata.studio" }],
};

/** Абсолютний URL для OG / canonical assets. */
export function absoluteUrl(pathOrUrl?: string | null) {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = getSiteUrl();
  return `${base}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/** Instagram fata.studio: футер і sameAs у JSON-LD. */
export const INSTAGRAM_URL = "https://www.instagram.com/fatastudio_ua/";
