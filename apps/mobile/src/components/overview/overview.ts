// Логіка Огляду. Еталон — apps/web/src/components/couple-dashboard.tsx і
// couple-post-wedding-overview.tsx, couple-overview.tsx: у вебі ці функції живуть усередині
// компонентів, тому тут переписані 1:1 (тести поруч).
import type { BudgetItem } from "@/lib/budget-api";
import type { DashboardInsights, VendorPipeline, Wedding, WeddingTask } from "@/lib/dashboard-api";
import type { DayPlanEvent } from "@/lib/day-plan";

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

// ── До весілля (couple-overview.tsx) ────────────────────────────────────────

export const DAY_PLAN_OVERVIEW_PREVIEW = 4;

/** «150 днів» / «сьогодні» / «вже відбулось» — жирна частина привітання. */
export function daysLabel(daysLeft: number) {
  if (daysLeft > 0) return `${daysLeft} ${plural(daysLeft, "день", "дні", "днів")}`;
  return daysLeft === 0 ? "сьогодні" : "вже відбулось";
}

/** Текст перед `daysLabel`: «…одружуєтесь через 150 днів», але «…одружуєтесь сьогодні» (QA-BUGS №33). */
export function daysLead(daysLeft: number) {
  return daysLeft > 0 ? "одружуєтесь через " : "одружуєтесь ";
}

/** Як formatMoneyUsd у couple-overview.tsx (uk-UA: «$9 268»). */
export function formatMoneyUsdUk(uah: number) {
  const usd = Math.round(uah / USD_RATE);
  return `$${new Intl.NumberFormat("uk-UA").format(usd)}`;
}

/** Заповнені категорії з обраного плану / розмір плану. */
export function vendorPlanProgress(pipeline: VendorPipeline | null | undefined) {
  const plan = pipeline?.plan ?? [];
  if (!pipeline || !plan.length) return { filled: 0, total: 0 };
  const filledCategories = new Set(pipeline.manual.map((item) => item.category).filter(Boolean));
  const filled = plan.filter((slug) => filledCategories.has(slug)).length;
  return { filled, total: plan.length };
}

/** Витрати для картки: сума max(факт, план) по бюджету, інакше — з insights. */
export function overviewSpend(
  budgetItems: Pick<BudgetItem, "actual" | "estimated">[] | null | undefined,
  insights: DashboardInsights | null | undefined,
) {
  if (budgetItems?.length) {
    return budgetItems.reduce((total, item) => total + Math.max(item.actual, item.estimated), 0);
  }
  return insights ? Math.max(insights.budget.actual, insights.budget.estimated) : 0;
}

/** Готовність: живі задачі (не insights), щоб прогрес оновлювався одразу. */
export function readiness(tasks: Pick<WeddingTask, "status">[]) {
  const done = tasks.filter((task) => task.status === "DONE").length;
  const total = tasks.length;
  return { done, total, remaining: total - done, progress: Math.round((done / Math.max(total, 1)) * 100) };
}

/** Прогрес показуємо, коли почали розумне планування або є власні (не стартові) задачі. */
export function showReadiness(tasks: Pick<WeddingTask, "categorySlug">[], smartPlanningStarted: boolean) {
  return smartPlanningStarted || tasks.some((task) => !task.categorySlug?.startsWith("starter-"));
}

/** Банер «Запросіть …»: лише власнику, поки партнера немає і банер не закрили. */
export function showPartnerInvite(wedding: Pick<Wedding, "myRole" | "members">, dismissed: boolean) {
  const isOwner = (wedding.myRole ?? "OWNER") === "OWNER";
  const hasPartner = (wedding.members ?? []).some((member) => member.role === "PARTNER");
  return isOwner && !hasPartner && !dismissed;
}

/** Картка «Гості»: скільки в списку, прийдуть / очікуємо / не прийдуть, відповіли. */
export function guestSummary(insights: DashboardInsights | null | undefined, weddingGuests: number) {
  const inList = insights?.rsvp.total ?? 0;
  const yes = insights?.rsvp.yes ?? 0;
  const no = insights?.rsvp.no ?? 0;
  return {
    inList,
    count: inList || weddingGuests,
    yes,
    no,
    waiting: (insights?.rsvp.pending ?? 0) + (insights?.rsvp.maybe ?? 0),
    answered: yes + no,
  };
}

/** План дня на огляді: перші 4 події, скільки їх усього і скільки не влізло в прев'ю. */
export function dayPlanSummary(events: DayPlanEvent[]) {
  const preview = events.slice(0, DAY_PLAN_OVERVIEW_PREVIEW);
  return { preview, planned: events.length, hidden: events.length - preview.length };
}

/** «4 події» — бейдж картки плану дня. */
export function dayPlanEventsLabel(n: number) {
  return `${n} ${plural(n, "подія", "події", "подій")}`;
}

/** «Ще 3 події в плані» — під прев'ю, коли показано не все. */
export function moreDayPlanEventsLabel(n: number) {
  return `Ще ${dayPlanEventsLabel(n)} в плані`;
}
