// Чиста логіка редактора сайту — порт website-editor.tsx, *-tab.tsx і design-catalog.ts.
import type { WebsiteContent, WebsiteSections } from "@/lib/website-api";

export type EditorTab = "design" | "content" | "settings";

export const EDITOR_TABS: readonly { id: EditorTab; label: string }[] = [
  { id: "design", label: "Дизайн" },
  { id: "content", label: "Наповнення" },
  { id: "settings", label: "Налаштування" },
];

export const DESIGNS = [
  { id: "classic-white", name: "Сучасний", description: "Елегантна типографія з круглими зображеннями" },
  { id: "gentle", name: "Ніжний", description: "М’які тони та квіткові візерунки" },
  { id: "botanical", name: "Ботанічний", description: "Елегантні органічні лінії листя та мінімалізм" },
  { id: "fashion", name: "Фешенебельний", description: "Вишуканий дизайн у червоному кольорі" },
] as const;

/** Не тема, а замовлення: замість вибору — форма заявки. */
export const CUSTOM_DESIGN = {
  id: "custom",
  name: "Кастомний дизайн",
  description: "Ви можете замовити у нас оригінальний дизайн сайту саме для вас",
  thumb: "/landing/hero-photo.jpg",
} as const;

export const DOMAIN_SUFFIX = ".fata.studio";

export function splitHeadline(headline: string): [string, string] {
  const parts = headline.split(/\s+(?:та|і|й|and|&)\s+/i);
  if (parts.length >= 2) return [parts[0].trim(), parts.slice(1).join(" ").trim()];
  return [headline.trim(), ""];
}

export function joinNames(bride: string, groom: string) {
  const a = bride.trim();
  const b = groom.trim();
  if (a && b) return `${a} та ${b}`;
  return a || b;
}

/** Латиниця, цифри й дефіси; дефіс у кінці лишаємо, поки друкують. */
export function slugDraft(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-/, "");
}

/**
 * Поле адреси показує `slug.fata.studio`, як у вебі (slugFromAddress у website-editor-settings-tab.tsx).
 * Відмінності: дефіс у кінці лишаємо, поки людина пише, а літери, надруковані після суфікса
 * (каретка в RN після зміни значення стрибає в кінець), дописуємо до адреси.
 */
export function slugFromAddress(value: string) {
  const address = value.trim().toLowerCase().replace(/^https?:\/\//, "");
  const at = address.indexOf(DOMAIN_SUFFIX);
  const slug =
    at >= 0
      ? address.slice(0, at) + address.slice(at + DOMAIN_SUFFIX.length)
      : (address.replace(/\/.*$/, "").split(".")[0] ?? address);
  return slugDraft(slug);
}

export function dateLabelToIso(label?: string) {
  const m = label?.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/);
  if (!m) return "";
  const year = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${year}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

export function isoToDateLabel(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : null;
}

export function setGalleryImage(gallery: string[], index: number, url: string) {
  const next = [...gallery];
  while (next.length <= index) next.push("");
  next[index] = url;
  while (next.length && !next[next.length - 1]) next.pop();
  return next;
}

// rsvp — окремий блок редактора, не входить у «Деталі весілля».
const DETAIL_KEYS = ["dressCode", "registry", "travel", "gallery", "qa"] as const;

export function detailsOn(sections: WebsiteSections) {
  return DETAIL_KEYS.some((key) => sections[key]);
}

/** Головний перемикач «Деталі весілля»: вмикає дрескод і подарунки, вимикає все. */
export function toggleDetails(sections: WebsiteSections, on: boolean): WebsiteSections {
  if (on) return { ...sections, dressCode: true, registry: true };
  return { ...sections, dressCode: false, registry: false, travel: false, gallery: false, qa: false };
}

/** Тексти, які сервер підставляє в новий сайт. Пара бачить їх як заповнені поля, тож
 *  незмінені ховаємо: поле порожнє з підказкою «Наприклад: …», а сайт такий текст не показує. */
const TEMPLATE_TEXT_KEYS = [
  "subheadline",
  "storyBody",
  "dressCodeBody",
  "galleryTitle",
  "travelBody",
  "registryBody",
  "rsvpBody",
] as const;

export function clearTemplateTexts(content: WebsiteContent, defaults: WebsiteContent): WebsiteContent {
  const same = (value: string | undefined, fallback: string | undefined) =>
    Boolean(value?.trim()) && value?.trim() === fallback?.trim();
  const next: WebsiteContent = { ...content };
  for (const key of TEMPLATE_TEXT_KEYS) {
    if (same(content[key], defaults[key])) next[key] = "";
  }
  const [other, ...restQa] = content.qaItems;
  if (other) {
    const answer = same(other.answer, defaults.qaItems[0]?.answer) ? "" : other.answer;
    next.qaItems = [{ question: OTHER_TITLE, answer }, ...restQa];
  }
  const defaultDetails = defaults.scheduleItems.map((item) => item.detail);
  next.scheduleItems = content.scheduleItems.map((item) =>
    defaultDetails.some((detail) => same(item.detail, detail)) ? { ...item, detail: "" } : item,
  );
  return next;
}

/** Які пункти «Деталей весілля» увімкнені: запам'ятати перед вимкненням усього блоку. */
export function pickDetails(sections: WebsiteSections): Partial<WebsiteSections> | null {
  if (!detailsOn(sections)) return null;
  return Object.fromEntries(DETAIL_KEYS.map((key) => [key, sections[key]]));
}

/** Подія без часу, назви й локації — видаляємо без підтвердження. */
export function isEmptyEvent(item: { time: string; title: string; detail: string }) {
  return !item.time.trim() && !item.title.trim() && !item.detail.trim();
}

/** «Про наречену…»: увімкнений, але порожній текст веб зберігає як пробіл. */
export function toggleText(value: string, on: boolean) {
  if (!on) return "";
  return value.trim() ? value : " ";
}

export function shownText(value: string) {
  return value === " " ? "" : value;
}

/** Пункт «Інше» на сайті — перший qaItem; заголовок на сайті — його question. Редактор питання не
 *  показує, тож це завжди «Інше» (раніше лишалось шаблонне «Квіти» з сервера). */
export const OTHER_TITLE = "Інше";

export function setOtherAnswer(items: WebsiteContent["qaItems"], answer: string) {
  return [{ question: OTHER_TITLE, answer }, ...items.slice(1)];
}
