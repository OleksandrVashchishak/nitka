/**
 * Категорії розумного планування (+ «Інше»): Завдання в апці й Бюджет (веб і апка).
 * У API категорія пишеться як `<план>@<кабінет>` — старий код читає кабінетну частину.
 */
import { resolveCabinetCategory, type CabinetCategoryId } from "@/lib/cabinet-categories";
import { planCategorySlug } from "@/lib/smart-planning";
import { CATEGORIES, type CategoryId } from "@/lib/smart-planning-config";

export type PlanCategory = CategoryId | "other";

/** «Локації без ресторану» у списку немає (показується як «Банкет»), «Команда» тут «Підрядники». */
export const PLAN_CATEGORY_OPTIONS: { value: PlanCategory; label: string }[] = [
  ...CATEGORIES.filter(({ id }) => id !== "offsite").map(({ id, title }) => ({
    value: id,
    label: id === "team" ? "Підрядники" : title,
  })),
  { value: "other", label: "Інше" },
];

const CABINET_TO_PLAN: Record<CabinetCategoryId, PlanCategory> = {
  vendors: "team",
  attire: "looks",
  decor: "decor",
  banquet: "banquet",
  print: "guests",
  other: "other",
};

function isPlanCategory(id: string): id is CategoryId {
  return CATEGORIES.some((category) => category.id === id);
}

/** Slug для API: `<план>@<кабінет>`, «Інше» — `other`. */
export function planCategoryToSlug(category: PlanCategory) {
  return category === "other" ? "other" : planCategorySlug(category);
}

/**
 * Категорія плану зі slug, інакше — найближча за категорією кабінету (старі записи).
 * Формати: `<план>@<кабінет>`, `other`, стартова задача `starter-…@<кабінет>@<план>`.
 */
export function planCategoryOf(slug: string | null | undefined, title = ""): PlanCategory {
  const [base, , starterPlan] = (slug ?? "").split("@");
  if (starterPlan && (starterPlan === "other" || isPlanCategory(starterPlan))) {
    return starterPlan === "offsite" ? "banquet" : starterPlan;
  }
  if (base === "offsite") return "banquet";
  if (isPlanCategory(base)) return base;
  return CABINET_TO_PLAN[resolveCabinetCategory(slug, title)];
}

/** Стартова задача (`starter-plan` / `-guests` / `-budget`), якій категорію ще не обирали (немає `@…`). */
export function isUncategorizedStarter(slug: string | null | undefined) {
  return !!slug && slug.startsWith("starter-") && !slug.includes("@");
}

/**
 * Slug задачі з обраною категорією. Стартова задача зберігає свою основу:
 * `starter-plan@<кабінет>@<план>` — старий код читає кабінет, новий — план.
 */
export function taskCategorySlug(currentSlug: string | null | undefined, category: PlanCategory) {
  if (!currentSlug?.startsWith("starter-")) return planCategoryToSlug(category);
  const cabinet = category === "other" ? "other" : planCategoryToSlug(category).split("@")[1];
  return `${currentSlug.split("@")[0]}@${cabinet}@${category}`;
}

/** Кольори тега категорії на Завданнях (апка й веб): у кожної свій пастельний, «Інше» — сірий. */
export const PLAN_CATEGORY_COLORS: Record<PlanCategory, { background: string; color: string }> = {
  basics: { background: "#eef8d6", color: "#4a6512" },
  ceremony: { background: "#eeebfc", color: "#4f43a3" },
  traditions: { background: "#f4ece2", color: "#76552f" },
  team: { background: "#e5eefa", color: "#2d5c99" },
  decor: { background: "#fbe9f4", color: "#953877" },
  looks: { background: "#fdece0", color: "#984915" },
  guests: { background: "#e1f4ee", color: "#1d6b5a" },
  banquet: { background: "#fcf2d9", color: "#84600e" },
  offsite: { background: "#fcf2d9", color: "#84600e" },
  wedding_day: { background: "#fde7e2", color: "#ab3d28" },
  honeymoon: { background: "#dff2fa", color: "#1b6a8a" },
  other: { background: "#f0f0f0", color: "#5c5c5c" },
};

export function planCategoryLabel(category: PlanCategory) {
  return PLAN_CATEGORY_OPTIONS.find((option) => option.value === category)?.label ?? "Інше";
}
