import { getSiteUrl } from "@/lib/site";

export type BlogAuthor = {
  slug: string;
  name: string;
  initials: string;
  role: string;
  bio: string;
  /** Про що пише — для сторінки автора і knowsAbout у Person. */
  topics: string[];
};

export const BLOG_AUTHORS: Record<string, BlogAuthor> = {
  oleksandr: {
    slug: "oleksandr",
    name: "Олександр",
    initials: "О",
    role: "Співзасновник fata.studio",
    bio: "Будує планер fata.studio: бюджет, список гостей, розсадку й план дня. Пише про те, як розкласти підготовку до весілля в правильному порядку і порахувати гроші та час без сюрпризів.",
    topics: [
      "планування весілля",
      "бюджет весілля",
      "розсадка гостей",
      "таймінг весільного дня",
    ],
  },
  olha: {
    slug: "olha",
    name: "Ольга",
    initials: "О",
    role: "Співзасновниця fata.studio",
    bio: "Відповідає в fata.studio за те, як пари проходять підготовку: чек листи, запрошення, роботу з гостями. Пише про те, що написати, кого кликати і як не загубити дрібниці.",
    topics: [
      "чек лист підготовки",
      "запрошення на весілля",
      "список гостей",
      "невелике весілля",
    ],
  },
};

/** Хто написав статтю. Автори чергуються; нові статті додавайте сюди теж. */
const POST_AUTHORS: Record<string, keyof typeof BLOG_AUTHORS> = {
  "yak-orhanizuvaty-vesillya": "oleksandr",
  "pidhotovka-do-vesillya-chek-lyst": "olha",
  "skilky-koshtuye-vesillya": "oleksandr",
  "yak-orhanizuvaty-nevelyke-vesillya-nedoroho": "olha",
  "yak-zrobyty-elektronne-zaproshennya-na-vesillya": "oleksandr",
  "tekst-zaproshennya-na-vesillya": "olha",
  "yak-sklasty-spysok-hostey-na-vesillya": "oleksandr",
  "pravyla-rozsadky-hostey-na-vesilli": "olha",
  "taiminh-vesilnoho-dnya": "oleksandr",
  "vesilnyy-planer-paperovyy-chy-onlayn": "olha",
};

export function authorForPost(slug: string): BlogAuthor {
  const key = POST_AUTHORS[slug];
  if (key) return BLOG_AUTHORS[key];
  // Стаття без запису — стабільно розподіляємо за slug, щоб автор не «стрибав».
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 2 === 0 ? BLOG_AUTHORS.oleksandr : BLOG_AUTHORS.olha;
}

export function authorHref(author: { slug: string }) {
  return `/avtor/${author.slug}`;
}

export function authorId(author: { slug: string }) {
  return `${getSiteUrl()}${authorHref(author)}#person`;
}

/** Person для JSON-LD. */
export function authorJsonLd(author: BlogAuthor) {
  const siteUrl = getSiteUrl();
  return {
    "@type": "Person",
    "@id": authorId(author),
    name: author.name,
    jobTitle: author.role,
    description: author.bio,
    url: `${siteUrl}${authorHref(author)}`,
    knowsAbout: author.topics,
    worksFor: { "@id": `${siteUrl}/#organization` },
  };
}
