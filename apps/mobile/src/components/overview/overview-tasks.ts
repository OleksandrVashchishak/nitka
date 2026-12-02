// Логіка задач на Огляді. Еталон — couple-overview.tsx (у вебі всередині компонента):
// «доба на огляді» для щойно виконаних, топ-7 за дедлайном, колір дати, відповідальний,
// що зберігається при редагуванні, «Розпочати розумне планування».
import { resolveCabinetCategory, type CabinetCategoryId } from "@/lib/cabinet-categories";
import type { TaskAssignee, WeddingTask } from "@/lib/dashboard-api";

/** Чекнуті на огляді лишаються видимими добу (і після перезапуску). */
export const DONE_LINGER_MS = 24 * 60 * 60 * 1000;
export const OVERVIEW_TASKS_LIMIT = 7;
const SOON_DAYS = 14;
const NO_DUE = "9999-99-99";

/** taskId → коли чекнули (мс). */
export type DoneLingerMap = Record<string, number>;

export function pruneDoneLinger(map: DoneLingerMap, now = Date.now()): DoneLingerMap {
  const next: DoneLingerMap = {};
  for (const [id, at] of Object.entries(map)) {
    if (typeof at === "number" && now - at < DONE_LINGER_MS) next[id] = at;
  }
  return next;
}

/** Розбір збереженої мапи: битий JSON або не об'єкт — порожня мапа. */
export function parseDoneLinger(raw: string | null, now = Date.now()): DoneLingerMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return pruneDoneLinger(parsed as DoneLingerMap, now);
  } catch {
    return {};
  }
}

/** Коли спливе найближчий термін (мс від `now`), або null. */
export function nextLingerExpiry(map: DoneLingerMap, now = Date.now()) {
  const times = Object.values(map).map((at) => at + DONE_LINGER_MS - now);
  return times.length ? Math.max(Math.min(...times), 0) : null;
}

export type OverviewTaskItem = { task: WeddingTask; due: string | null; done: boolean };

/**
 * Задачі для Огляду: виконані ховаємо, якщо їх не чекнули щойно (до доби);
 * сортування за дедлайном без «виконані вниз» — інакше чекнута вилітає з топ-7.
 */
export function overviewTasks(tasks: WeddingTask[], linger: DoneLingerMap, now = Date.now()): OverviewTaskItem[] {
  return tasks
    .map((task) => {
      const at = linger[task.id];
      const lingering = typeof at === "number" && now - at < DONE_LINGER_MS;
      const done = task.status === "DONE";
      return { task, due: task.dueDate ? task.dueDate.slice(0, 10) : null, done, settledDone: done && !lingering };
    })
    .filter(({ settledDone }) => !settledDone)
    .sort((a, b) => (a.due ?? NO_DUE).localeCompare(b.due ?? NO_DUE))
    .slice(0, OVERVIEW_TASKS_LIMIT)
    .map(({ task, due, done }) => ({ task, due, done }));
}

export function formatTaskDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

/**
 * Колір дати: прострочено або впродовж `soonDays` — акцент (як taskDateTone у вебі, дати в UTC).
 * Огляд — 14 днів, Завдання — 30.
 */
export function taskDateTone(due: string | null, done: boolean, now = new Date(), soonDays = SOON_DAYS): "overdue" | "soon" | "normal" {
  if (!due || done) return "normal";
  const today = now.toISOString().slice(0, 10);
  if (due < today) return "overdue";
  const soon = new Date(now);
  soon.setDate(soon.getDate() + soonDays);
  return due <= soon.toISOString().slice(0, 10) ? "soon" : "normal";
}

const ASSIGNEES: readonly TaskAssignee[] = ["owner", "partner", "both", "none", "other"];

export function taskAssignee(task: Pick<WeddingTask, "assignee">): TaskAssignee {
  return task.assignee && ASSIGNEES.includes(task.assignee) ? task.assignee : "none";
}

/**
 * Тіло PATCH для зміни відповідального з меню або null, якщо нічого не змінилося
 * (як onSetAssignee у вебі: для «Хтось інший» зберігаємо ім'я, для решти — скидаємо).
 */
export function assigneePatch(task: Pick<WeddingTask, "assignee" | "assigneeName">, assignee: TaskAssignee, name?: string | null) {
  const current = task.assignee && ASSIGNEES.includes(task.assignee) ? task.assignee : null;
  const nextName = assignee === "other" ? (name !== undefined ? name : (task.assigneeName ?? null)) : null;
  const sameName = assignee !== "other" || (task.assigneeName?.trim() ?? "") === (nextName?.trim() ?? "");
  if (current === assignee && sameName) return null;
  return { assignee, assigneeName: assignee === "other" ? nextName : null };
}

/** `category` — тільки у формі Завдань (на Огляді поля немає, як у вебі). */
export type TaskEditForm = { title: string; due: string; who: TaskAssignee; otherName: string; category: CabinetCategoryId | "" };

export const EMPTY_TASK_FORM: TaskEditForm = { title: "", due: "", who: "none", otherName: "", category: "" };

export function taskEditForm(task: WeddingTask): TaskEditForm {
  return {
    category: resolveCabinetCategory(task.categorySlug, task.title),
    title: task.title,
    due: task.dueDate?.slice(0, 10) ?? "",
    who: task.assignee ?? "none",
    otherName: task.assigneeName?.trim() ?? "",
  };
}

/** Тіло PATCH форми редагування: назву міняємо лише у власних задач (шаблонні — ні). */
export function taskEditBody(task: Pick<WeddingTask, "isCustom">, form: TaskEditForm) {
  return {
    ...(task.isCustom ? { title: form.title.trim() } : {}),
    dueDate: form.due.trim() ? form.due.trim() : null,
    assignee: form.who,
    assigneeName: form.who === "other" ? form.otherName.trim() || null : null,
  };
}

/** «Розпочати розумне планування» замість «Переглянути всі завдання» — поки нічого не почато. */
export function isTasksFirstState(input: { smartPlanningStarted: boolean; done: number; hasGuests: boolean; hasSpend: boolean }) {
  return !input.smartPlanningStarted && input.done === 0 && !input.hasGuests && !input.hasSpend;
}

/** Замінити задачу в списку весілля (відповідь сервера або оптимістичний стан). */
export function replaceTask<T extends { tasks: WeddingTask[] }>(wedding: T, task: WeddingTask): T {
  return { ...wedding, tasks: wedding.tasks.map((item) => (item.id === task.id ? task : item)) };
}

export function removeTask<T extends { tasks: WeddingTask[] }>(wedding: T, taskId: string): T {
  return { ...wedding, tasks: wedding.tasks.filter((item) => item.id !== taskId) };
}
