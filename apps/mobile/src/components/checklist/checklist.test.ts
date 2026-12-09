import { EMPTY_TASK_FORM } from "@/components/overview/overview-tasks";
import type { WeddingTask } from "@/lib/dashboard-api";

import {
  activeFilterCount,
  countRows,
  createTaskBody,
  doneIds,
  EMPTY_FILTERS,
  filterRows,
  searchRows,
  sortRows,
  toRows,
  updateTaskBody,
  taskPlanCategory,
  PLAN_CATEGORY_OPTIONS,
  TYPE_OPTIONS,
  taskCategoryTag,
  isUncategorizedStarter,
} from "./checklist";

const task = (id: string, patch: Partial<WeddingTask> = {}): WeddingTask => ({
  id,
  title: `Задача ${id}`,
  status: "TODO",
  dueDate: null,
  sortOrder: 0,
  isCustom: true,
  ...patch,
});

const now = new Date(Date.UTC(2026, 11, 2, 12));
const ids = (rows: { task: WeddingTask }[]) => rows.map((row) => row.task.id);

const tasks = [
  task("a1", { title: "Обрати ведучого", dueDate: "2026-12-20T00:00:00.000Z", categorySlug: "host" }),
  task("a2", { title: "Дегустація", dueDate: "2026-11-20", categorySlug: "catering" }),
  task("a3", { title: "Бюджет", status: "DONE", dueDate: "2026-11-01", categorySlug: "budget" }),
  task("a4", { title: "Абетка", dueDate: null, categorySlug: "decor" }),
  task("a5", { title: "Цього тижня", dueDate: "2026-12-05", categorySlug: "print" }),
];
const rows = toRows(tasks);

describe("checklist", () => {
  it("рядки: дата без часу, категорія й відповідальний", () => {
    expect(rows[0]).toMatchObject({ due: "2026-12-20", type: "team", who: "none", done: false });
    expect(rows[2]).toMatchObject({ type: "other", done: true });
  });

  it("лічильники фільтрів", () => {
    const counts = countRows(rows, now);
    expect(counts.status).toEqual({ all: 5, open: 4, done: 1 });
    expect(counts.types).toMatchObject({ all: 5, team: 1, banquet: 1, other: 1, decor: 1, guests: 1, looks: 0 });
    // виконана прострочена не рахується; «цього тижня» — від сьогодні до +7
    expect(counts.due).toEqual({ all: 5, overdue: 1, week: 1 });
  });

  it("термінові зверху: прострочені, далі за датою, без дати — в кінці, виконані на вході — внизу", () => {
    expect(ids(sortRows(rows, "urgent", doneIds(tasks), now))).toEqual(["a2", "a5", "a1", "a4", "a3"]);
    // чекнута під час роботи не стрибає вниз
    expect(ids(sortRows(rows, "urgent", new Set(), now))).toEqual(["a3", "a2", "a5", "a1", "a4"]);
  });

  it("за алфавітом і недавно додані", () => {
    const done = doneIds(tasks);
    expect(ids(sortRows(rows, "alpha", done, now))).toEqual(["a4", "a2", "a1", "a5", "a3"]);
    expect(ids(sortRows(rows, "recent", done, now))).toEqual(["a5", "a4", "a2", "a1", "a3"]);
  });

  it("фільтри статусу, категорії й терміну", () => {
    const done = new Set<string>();
    expect(ids(filterRows(rows, { ...EMPTY_FILTERS, status: "done" }, "urgent", done, now))).toEqual(["a3"]);
    expect(ids(filterRows(rows, { ...EMPTY_FILTERS, type: "decor" }, "urgent", done, now))).toEqual(["a4"]);
    expect(ids(filterRows(rows, { ...EMPTY_FILTERS, due: "overdue" }, "urgent", done, now))).toEqual(["a2"]);
    expect(ids(filterRows(rows, { ...EMPTY_FILTERS, due: "week" }, "urgent", done, now))).toEqual(["a5"]);
    expect(activeFilterCount({ status: "open", type: "all", due: "week" })).toBe(2);
  });

  it("пошук по всьому списку", () => {
    expect(ids(searchRows(rows, "обрати", "urgent", new Set(), now))).toEqual(["a1"]);
    expect(searchRows(rows, "", "urgent", new Set(), now)).toEqual([]);
  });

  it("тіло створення", () => {
    expect(createTaskBody({ ...EMPTY_TASK_FORM, title: " Торт ", due: "2027-01-10", who: "partner" })).toEqual({
      title: "Торт",
      dueDate: "2027-01-10",
      categorySlug: "other",
      sortOrder: 1,
      assignee: "partner",
      assigneeName: null,
    });
    expect(createTaskBody({ ...EMPTY_TASK_FORM, title: "Т", category: "decor", who: "other", otherName: " Мама " })).toEqual({
      title: "Т",
      categorySlug: "decor",
      sortOrder: 0,
      assignee: "other",
      assigneeName: "Мама",
    });
  });

  it("тіло редагування: категорія лише якщо змінили, стартові — суфіксом", () => {
    const form = { ...EMPTY_TASK_FORM, title: "Нова", category: "vendors" as const };
    expect(updateTaskBody(tasks[0], form)).not.toHaveProperty("categorySlug");
    expect(updateTaskBody(tasks[0], { ...form, category: "decor" }).categorySlug).toBe("decor");
    const starter = task("s", { isCustom: false, categorySlug: "starter-plan", title: "Побудувати список завдань" });
    const body = updateTaskBody(starter, { ...form, category: "decor" });
    expect(body.categorySlug).toBe("starter-plan@decor");
    expect(body).not.toHaveProperty("title");
  });

  it("категорії форми — блоки розумного планування, slug = план@кабінет", () => {
    expect(PLAN_CATEGORY_OPTIONS.map((option) => option.label)).not.toContain("Локація без ресторану");
    expect(PLAN_CATEGORY_OPTIONS.map((option) => option.label)).toContain("Підрядники");
    expect(PLAN_CATEGORY_OPTIONS.map((option) => option.label)).not.toContain("Команда");
    expect(TYPE_OPTIONS).toHaveLength(PLAN_CATEGORY_OPTIONS.length + 1);
    expect(taskCategoryTag({ categorySlug: "team@vendors", title: "" })).toMatchObject({ label: "Підрядники", other: false });
    expect(taskCategoryTag({ categorySlug: "other", title: "" })).toMatchObject({ label: "Інше", other: true });
    expect(createTaskBody({ ...EMPTY_TASK_FORM, title: "Т" }, "looks").categorySlug).toBe("looks@attire");
    expect(taskPlanCategory({ categorySlug: "offsite@banquet", title: "" })).toBe("banquet");
    expect(taskPlanCategory({ categorySlug: "decor", title: "" })).toBe("decor");
    expect(createTaskBody({ ...EMPTY_TASK_FORM, title: "Т" }, "other").categorySlug).toBe("other");
    expect(PLAN_CATEGORY_OPTIONS.at(-1)).toEqual({ value: "other", label: "Інше" });
    const form = { ...EMPTY_TASK_FORM, title: "Нова" };
    expect(updateTaskBody(tasks[0], form, taskPlanCategory(tasks[0]))).not.toHaveProperty("categorySlug");
    expect(updateTaskBody(tasks[0], form, "honeymoon").categorySlug).toBe("honeymoon@other");
    const starter = task("s", { isCustom: false, categorySlug: "starter-plan", title: "Побудувати список завдань" });
    expect(updateTaskBody(starter, form, "team").categorySlug).toBe("starter-plan@vendors@team");
    // Категорія плану стартової задачі не губиться (раніше «Церемонія» ставала «Інше»)
    expect(taskPlanCategory({ categorySlug: "starter-plan@other@ceremony", title: "" })).toBe("ceremony");
  });

  it("стартові задачі без категорії — без тега", () => {
    expect(isUncategorizedStarter("starter-guests")).toBe(true);
    expect(isUncategorizedStarter("starter-plan@decor")).toBe(false);
    expect(isUncategorizedStarter("decor")).toBe(false);
    expect(isUncategorizedStarter(null)).toBe(false);
  });
});
