// Чисті функції дашборда сайту — порт website-dashboard.tsx.
import { knownWeddingDate } from "@/lib/known-wedding-date";
import type { WeddingWebsite } from "@/lib/website-api";

export type SummaryVariant = "draft" | "unpublished" | "published";

const MONTHS = [
  "січня", "лютого", "березня", "квітня", "травня", "червня",
  "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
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

export function genitiveFirst(name: string) {
  const first = name.trim().split(/\s+/)[0] || name;
  if (first.endsWith("я") || first.endsWith("а")) return `${first.slice(0, -1)}і`;
  if (first.endsWith("й")) return `${first.slice(0, -1)}я`;
  if (first.endsWith("о")) return `${first}а`;
  return first;
}

export function summaryVariant(site: Pick<WeddingWebsite, "published" | "publishedAt">): SummaryVariant {
  if (site.published) return "published";
  return site.publishedAt ? "unpublished" : "draft";
}

export function summaryTexts(site: Pick<WeddingWebsite, "wedding">) {
  const one = site.wedding.partnerOneName?.trim() || "Пара";
  const two = site.wedding.partnerTwoName?.trim() || "";
  const weddingDate = knownWeddingDate(site.wedding);
  const date = weddingDate ? ` ${formatUaDate(weddingDate)}` : "";
  return {
    names: two ? `${one} & ${two}` : one,
    description: two
      ? `Запрошення на весілля ${genitiveFirst(one)} і ${genitiveFirst(two)}${date}`
      : `Запрошення на весілля${date}`,
    weddingDate,
  };
}
