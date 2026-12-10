// Чисті функції дашборда сайту — порт website-dashboard.tsx.
import { knownWeddingDate } from "@/lib/known-wedding-date";
import { uaNameGenitive } from "@/lib/ua-name-case";
import type { WeddingWebsite } from "@/lib/website-api";

export type SummaryVariant = "draft" | "unpublished" | "published";

const MONTHS = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

export function formatUaDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} р.`;
}

export function formatEditDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${d.getFullYear()}`;
}

/** Родовий відмінок імені (перше слово): «Оля» → «Олі», «Роман» → «Романа». */
export function genitiveFirst(name: string) {
  const first = name.trim().split(/\s+/)[0] || name;
  return uaNameGenitive(first);
}

export function summaryVariant(
  site: Pick<WeddingWebsite, "published" | "publishedAt">,
): SummaryVariant {
  if (site.published) return "published";
  return site.publishedAt ? "unpublished" : "draft";
}

/** Опис на дашборді: «Опис вебсайту» з Налаштувань (його бачать гості з лінком), інакше складений. */
export function summaryTexts(
  site: Pick<WeddingWebsite, "wedding"> & {
    content?: Pick<WeddingWebsite["content"], "shareDescription">;
  },
) {
  const one = site.wedding.partnerOneName?.trim() || "Пара";
  const two = site.wedding.partnerTwoName?.trim() || "";
  const weddingDate = knownWeddingDate(site.wedding);
  const date = weddingDate ? ` ${formatUaDate(weddingDate)}` : "";
  return {
    names: two ? `${one} & ${two}` : one,
    description:
      site.content?.shareDescription?.trim() ||
      (two
        ? `Запрошення на весілля ${genitiveFirst(one)} і ${genitiveFirst(two)}${date}`
        : `Запрошення на весілля${date}`),
    weddingDate,
  };
}
