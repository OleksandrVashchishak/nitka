// Фільтри, сортування, лічильники й тіла запитів списку Завдань — як у couple-checklist-page.tsx
// (там ця логіка всередині компонента, тому тут переписана). Чисті функції; дати — у UTC, як у вебі.
import { taskAssignee, taskEditBody, type TaskEditForm } from "@/components/overview/overview-tasks";
import type { TaskCreateBody, TaskUpdateBody } from "@/components/overview/use-task-mutations";
import {
  cabinetCategoryMeta,
  cabinetCategoryToSlug,
  resolveCabinetCategory,
  type CabinetCategoryId,
  type CabinetCategoryTone,
} from "@/lib/cabinet-categories";
import type { TaskAssignee, WeddingTask } from "@/lib/dashboard-api";
import { matchesSearch } from "@/lib/list-search";
import { planCategorySlug } from "@/lib/smart-planning";
import { CATEGORIES, type CategoryId } from "@/lib/smart-planning-config";

export type StatusFilter = "all" | "open" | "done";
export type TypeFilter = "all" | FormCategory;
/** На мобілці у шторці лише «Всі / Прострочені / Цього тижня». */
export type DueFilter = "all" | "overdue" | "week";
export type SortMode = "urgent" | "date" | "alpha" | "recent";

export type ChecklistFilters = { status: StatusFilter; type: TypeFilter; due: DueFilter };

export const EMPTY_FILTERS: ChecklistFilters = { status: "all", type: "all", due: "all" };

export const SORT_OPTIONS = [
  { value: "urgent", label: "Термінові зверху" },
  { value: "date", label: "За датою" },
  { value: "alpha", label: "За алфавітом" },
  { value: "recent", label: "Недавно додані" },
] as const satisfies readonly { value: SortMode; label: string }[];


/** Дата «скоро» на Завданнях — 30 днів (на Огляді 14). */
export const CHECKLIST_SOON_DAYS = 30;
const WEEK_DAYS = 7;
const NO_DUE = "9999-99-99";

/** Категорії Завдань (форма, фільтр, теги) — блоки розумного планування; «Команда» тут «Підрядники». */
export type FormCategory = CategoryId | "other";

export const PLAN_CATEGORY_OPTIONS: { value: FormCategory; label: string }[] = [
  ...CATEGORIES.filter(({ id }) => id !== "offsite").map(({ id, title }) => ({
    value: id,
    label: id === "team" ? "Підрядники" : title,
  })),
  { value: "other", label: "Інше" },
];

const CABINET_TO_PLAN: Record<CabinetCategoryId, FormCategory> = {
  vendors: "team",
  attire: "looks",
  decor: "decor",
  banquet: "banquet",
  print: "guests",
  other: "other",
};

/** Slug категорії для API: `<план>@<кабінет>` (веб читає кабінетну частину), «Інше» — `other`. */
export function formCategorySlug(category: FormCategory) {
  return category === "other" ? "other" : planCategorySlug(category);
}

function isPlanCategory(id: string): id is CategoryId {
  return CATEGORIES.some((category) => category.id === id);
}

/** Категорія плану зі slug (`<план>@<кабінет>`), інакше — найближча за категорією кабінету. Спільна для Завдань і Бюджету. */
export function planCategoryOf(slug: string | null | undefined, title = ""): FormCategory {
  const base = (slug ?? "").split("@")[0];
  // «Локації без ресторану» у списку форми немає — показуємо як «Банкет» (так само в кабінеті).
  if (base === "offsite") return "banquet";
  if (isPlanCategory(base)) return base;
  return CABINET_TO_PLAN[resolveCabinetCategory(slug, title)];
}

export function planCategoryLabel(category: FormCategory) {
  return PLAN_CATEGORY_OPTIONS.find((option) => option.value === category)?.label ?? "Інше";
}

/** Категорія плану задачі. */
export function taskPlanCategory(task: Pick<WeddingTask, "categorySlug" | "title">): FormCategory {
  return planCategoryOf(task.categorySlug, task.title);
}

/** Колір тега категорії на Завданнях: у кожної категорії свій пастельний колір, «Інше» — сірий. */
export const PLAN_CATEGORY_COLORS: Record<FormCategory, { background: string; color: string }> = {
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

/** Фільтр «Тип» у шторці: «Всі» + ті самі категорії, що у формі. */
export const TYPE_OPTIONS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "Всі" },
  ...PLAN_CATEGORY_OPTIONS.map(({ value, label }) => ({ id: value, label })),
];

/** Стартова задача (`starter-plan` / `-guests` / `-budget`), якій категорію ще не обирали (немає `@…`). */
export function isUncategorizedStarter(slug: string | null | undefined) {
  return !!slug && slug.startsWith("starter-") && !slug.includes("@");
}

/** Тег на картці задачі: назва категорії + колір (колір — від категорії кабінету, як і раніше). */
export function taskCategoryTag(task: Pick<WeddingTask, "categorySlug" | "title">): {
  label: string;
  tone: CabinetCategoryTone;
  other: boolean;
  colors: { background: string; color: string };
} {
  const id = taskPlanCategory(task);
  const label = PLAN_CATEGORY_OPTIONS.find((option) => option.value === id)?.label ?? "Інше";
  const cabinet = id === "other" ? "other" : (formCategorySlug(id).split("@")[1] as CabinetCategoryId);
  return { label, tone: cabinetCategoryMeta(cabinet).tone, other: id === "other", colors: PLAN_CATEGORY_COLORS[id] };
}

export type ChecklistRow = {
  task: WeddingTask;
  due: string | null;
  type: FormCategory;
  who: TaskAssignee;
  done: boolean;
};

export function toRows(tasks: WeddingTask[]): ChecklistRow[] {
  return tasks.map((task) => ({
    task,
    // Лише справжній dueDate — запропоновані дати плану в списку не вигадуємо (як у вебі)
    due: task.dueDate ? task.dueDate.slice(0, 10) : null,
    type: taskPlanCategory(task),
    who: taskAssignee(task),
    done: task.status === "DONE",
  }));
}

function isoDay(now: Date, plusDays = 0) {
  const d = new Date(now);
  d.setDate(d.getDate() + plusDays);
  return d.toISOString().slice(0, 10);
}

export function countRows(rows: ChecklistRow[], now = new Date()) {
  const today = isoDay(now);
  const week = isoDay(now, WEEK_DAYS);
  const status = { all: rows.length, open: 0, done: 0 };
  const types = Object.fromEntries(TYPE_OPTIONS.map(({ id }) => [id, 0])) as Record<TypeFilter, number>;
  types.all = rows.length;
  const due = { all: rows.length, overdue: 0, week: 0 };
  for (const row of rows) {
    if (row.done) status.done += 1;
    else status.open += 1;
    types[row.type] += 1;
    if (!row.due) continue;
    if (row.due < today) {
      if (!row.done) due.overdue += 1;
    } else if (row.due <= week) {
      due.week += 1;
    }
  }
  return { status, types, due };
}

export function matchesFilters(row: ChecklistRow, filters: ChecklistFilters, now = new Date()) {
  if (filters.status === "open" && row.done) return false;
  if (filters.status === "done" && !row.done) return false;
  if (filters.type !== "all" && row.type !== filters.type) return false;
  if (filters.due !== "all") {
    const today = isoDay(now);
    if (!row.due) return false;
    if (filters.due === "overdue" && (row.due >= today || row.done)) return false;
    if (filters.due === "week" && (row.due < today || row.due > isoDay(now, WEEK_DAYS))) return false;
  }
  return true;
}

/**
 * Сортування як у вебі: виконані на момент завантаження — внизу (під час роботи з екраном
 * чекнута задача не стрибає), далі за режимом.
 */
export function sortRows(rows: ChecklistRow[], mode: SortMode, doneOnLoad: ReadonlySet<string>, now = new Date()) {
  const today = isoDay(now);
  return [...rows].sort((a, b) => {
    const aDone = doneOnLoad.has(a.task.id) ? 1 : 0;
    const bDone = doneOnLoad.has(b.task.id) ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    if (mode === "alpha") return a.task.title.localeCompare(b.task.title, "uk");
    if (mode === "recent") {
      // cuid() починається з часу створення: новіші id — більші
      return a.task.id < b.task.id ? 1 : a.task.id > b.task.id ? -1 : 0;
    }
    if (mode === "urgent") {
      const aOver = a.due && a.due < today ? 0 : 1;
      const bOver = b.due && b.due < today ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
    }
    const aDue = a.due ?? NO_DUE;
    const bDue = b.due ?? NO_DUE;
    if (aDue !== bDue) return aDue.localeCompare(bDue);
    return a.task.sortOrder - b.task.sortOrder;
  });
}

export function filterRows(
  rows: ChecklistRow[],
  filters: ChecklistFilters,
  mode: SortMode,
  doneOnLoad: ReadonlySet<string>,
  now = new Date(),
) {
  return sortRows(
    rows.filter((row) => matchesFilters(row, filters, now)),
    mode,
    doneOnLoad,
    now,
  );
}

/** Мобільний пошук — по всьому списку, без фільтрів. `term` уже нормалізований. */
export function searchRows(rows: ChecklistRow[], term: string, mode: SortMode, doneOnLoad: ReadonlySet<string>, now = new Date()) {
  if (!term) return [];
  return sortRows(
    rows.filter((row) => matchesSearch(row.task.title, term)),
    mode,
    doneOnLoad,
    now,
  );
}

export function activeFilterCount(filters: ChecklistFilters) {
  return [filters.status !== "all", filters.type !== "all", filters.due !== "all"].filter(Boolean).length;
}

export function doneIds(tasks: WeddingTask[]) {
  return new Set(tasks.filter((task) => task.status === "DONE").map((task) => task.id));
}

function categorySlug(category: CabinetCategoryId | "") {
  return category ? cabinetCategoryToSlug(category) : "other";
}

/** Тіло POST «Додати завдання». `plan` — категорія з форми (блок розумного планування). */
export function createTaskBody(form: TaskEditForm, plan?: FormCategory | ""): TaskCreateBody {
  const due = form.due.trim();
  return {
    title: form.title.trim(),
    ...(due ? { dueDate: due } : {}),
    categorySlug: plan ? formCategorySlug(plan) : categorySlug(form.category),
    sortOrder: form.who === "partner" ? 1 : 0,
    assignee: form.who,
    assigneeName: form.who === "other" ? form.otherName.trim() || null : null,
  };
}

/**
 * Тіло PATCH «Редагувати завдання»: як на Огляді + категорія, якщо її змінили.
 * Стартові задачі зберігають категорію суфіксом: starter-plan@decor.
 */
export function updateTaskBody(task: WeddingTask, form: TaskEditForm, plan?: FormCategory | ""): TaskUpdateBody {
  const body: TaskUpdateBody = taskEditBody(task, form);
  if (plan) {
    if (plan !== taskPlanCategory(task)) {
      const cabinet = formCategorySlug(plan).split("@")[1] ?? "other";
      body.categorySlug = task.categorySlug?.startsWith("starter-")
        ? `${task.categorySlug.split("@")[0]}@${cabinet}`
        : formCategorySlug(plan);
    }
    return body;
  }
  if (form.category && form.category !== resolveCabinetCategory(task.categorySlug, task.title)) {
    body.categorySlug = task.categorySlug?.startsWith("starter-")
      ? `${task.categorySlug.split("@")[0]}@${form.category}`
      : categorySlug(form.category);
  }
  return body;
}
