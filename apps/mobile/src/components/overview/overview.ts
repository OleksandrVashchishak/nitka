// Логіка Огляду. Еталон — apps/web/src/components/couple-dashboard.tsx і
// couple-post-wedding-overview.tsx: у вебі ці функції живуть усередині компонентів,
// тому тут переписані 1:1 (тести поруч).
import type { BudgetItem } from "@/lib/budget-api";
import type { DashboardInsights, VendorPipeline, Wedding } from "@/lib/dashboard-api";

const DAY_MS = 1000 * 60 * 60 * 24;
const USD_RATE = 41;

/** Скільки днів до весілля (від'ємне — уже відбулося). */
export function daysUntil(dateIso: string, now = new Date()) {
  const target = new Date(dateIso);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.ceil((end.getTime() - start.getTime()) / DAY_MS);
}

/** Імена пари з весілля або з імені користувача («Марія і Андрій»), як у couple-dashboard.tsx. */
export function coupleNames(wedding: Pick<Wedding, "partnerOneName" | "partnerTwoName">, userName: string) {
  const fallback = userName.split(/\s+(?:і|&|\+)\s+/i).map((name) => name.trim());
  const partnerOneName = wedding.partnerOneName || fallback[0] || userName || "";
  const partnerTwoName = wedding.partnerTwoName || fallback[1] || "";
  return {
    partnerOneFirst: partnerOneName.split(" ")[0] || "",
    partnerTwoFirst: partnerTwoName.split(" ")[0] || "",
  };
}

function plural(n: number, one: string, few: string, many: string) {
  const abs = Math.abs(n) % 100;
  const d = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (d === 1) return one;
  if (d >= 2 && d <= 4) return few;
  return many;
}

export function guestPhrase(n: number) {
  return `${n} ${plural(n, "гість відсвяткував", "гості відсвяткували", "гостей відсвяткували")} з вами ваш день`;
}

export function vendorPhrase(n: number) {
  return `${n} ${plural(n, "підрядник зробив", "підрядники зробили", "підрядників зробили")} цей день можливим`;
}

/** Як formatMoneyUsd у couple-post-wedding-overview.tsx (en-US: «$1,234»). */
export function formatMoneyUsd(uah: number) {
  const usd = Math.round(uah / USD_RATE);
  return `$${new Intl.NumberFormat("en-US").format(usd)}`;
}

export function postWeddingHeadline(partnerOneFirst: string, partnerTwoFirst: string) {
  const names = [partnerOneFirst, partnerTwoFirst]
    .map((name) => name.trim())
    .filter(Boolean)
    .join(" та ");
  return names ? `${names}, вітаємо Вас з одруженням!` : "Вітаємо Вас з одруженням!";
}

type StatsInput = {
  wedding: Pick<Wedding, "guests">;
  insights: DashboardInsights | null | undefined;
  pipeline: VendorPipeline | null | undefined;
  budgetItems: Pick<BudgetItem, "actual" | "estimated">[] | null | undefined;
};

/** Підсумки після весілля: гості, підрядники, фінальний бюджет (у грн). */
export function postWeddingStats({ wedding, insights, pipeline, budgetItems }: StatsInput) {
  const guests = insights?.rsvp.yes || insights?.rsvp.total || wedding.guests || 0;
  const vendors = pipeline?.manual.length ?? insights?.pipeline.total ?? 0;
  let spend = 0;
  if (budgetItems?.length) {
    spend = budgetItems.reduce((total, item) => total + Math.max(item.actual, item.estimated), 0);
  } else if (insights) {
    spend = Math.max(insights.budget.actual, insights.budget.estimated);
  }
  return { guests, vendors, spend };
}
