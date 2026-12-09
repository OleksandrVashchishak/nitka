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

/** Категорія плану зі slug, інакше — найближча за категорією кабінету (старі записи). */
export function planCategoryOf(slug: string | null | undefined, title = ""): PlanCategory {
  const base = (slug ?? "").split("@")[0];
  if (base === "offsite") return "banquet";
  if (isPlanCategory(base)) return base;
  return CABINET_TO_PLAN[resolveCabinetCategory(slug, title)];
}

export function planCategoryLabel(category: PlanCategory) {
  return PLAN_CATEGORY_OPTIONS.find((option) => option.value === category)?.label ?? "Інше";
}
