// Логіка візарда розумного планування, що у вебі живе всередині компонентів
// (smart-planning-wizard.tsx, couple-checklist-page.tsx: onSmartPlanComplete).
// Правила плану (видимість, дедлайни, групування) — спільні з вебом: @/lib/smart-planning.
import type { WeddingTask } from "@/lib/dashboard-api";
import { planCategorySlug, type PlanTask } from "@/lib/smart-planning";

export function toggleIn<T>(set: ReadonlySet<T>, id: T): Set<T> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** Блок кроку 2: усі відмічені → зняти всі, інакше відмітити всі. */
export function toggleBlock(doneIds: ReadonlySet<string>, ids: string[]): Set<string> {
  const allOn = ids.every((id) => doneIds.has(id));
  const next = new Set(doneIds);
  for (const id of ids) {
    if (allOn) next.delete(id);
    else next.add(id);
  }
  return next;
}

export function blockState(doneIds: ReadonlySet<string>, ids: string[]) {
  const onCount = ids.filter((id) => doneIds.has(id)).length;
  const allOn = onCount === ids.length;
  return { allOn, someOn: onCount > 0 && !allOn };
}

/** Розгорнуті з самого початку — перші 3 блоки; далі — як користувач перемкнув. */
export function isBlockOpen(openBlocks: Readonly<Record<string, boolean>>, id: string, index: number) {
  return openBlocks[id] ?? index < 3;
}

/** YYYY-MM-DD → ДД.ММ.РРРР */
export function formatDue(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/** YYYY-MM-DD з дати весілля або null. */
export function weddingDateIso(date: string | null | undefined) {
  return date ? date.slice(0, 10) : null;
}

export function existingTemplateIds(tasks: Pick<WeddingTask, "templateId">[]): Set<string> {
  return new Set(tasks.map((task) => task.templateId).filter((id): id is string => Boolean(id)));
}

/** Тіло POST /api/weddings/tasks/smart-plan. */
export function planTaskBodies(plan: PlanTask[]) {
  return plan.map((task) => ({
    templateId: task.id,
    title: task.labels.step3,
    categorySlug: planCategorySlug(task.category),
    ...(task.dueDate ? { dueDate: task.dueDate } : {}),
    isUrgent: task.isUrgent,
  }));
}

/** Стартова задача «Побудувати список завдань» — після плану вона виконана. */
export function findOpenStarterTask(tasks: WeddingTask[]) {
  const starter = tasks.find(
    (task) =>
      !task.isCustom && (task.categorySlug?.split("@")[0] === "starter-plan" || task.title === "Побудувати список завдань"),
  );
  return starter && starter.status !== "DONE" ? starter : null;
}
