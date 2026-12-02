// Мутації задач (couple-overview.tsx і couple-checklist-page.tsx: onToggle, onSetAssignee,
// onSaveTask, confirmDelete). Задачі живуть у кеші весілля — після відповіді сервера оновлюємо
// його без повторного запиту. Чекбокс — оптимістично: галочка й прогрес одразу, відкат при помилці.
// Тост помилки показує client-api; тут — лише haptic (DEV-RULES §6).
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createTask,
  deleteTask,
  updateTask,
  type TaskAssignee,
  type Wedding,
  type WeddingTask,
} from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";

import { assigneePatch, removeTask, replaceTask } from "./overview-tasks";
import { overviewKeys } from "./query-keys";

/** «Доба на огляді» — тільки на Огляді; на Завданнях її немає (як у вебі). */
type Linger = { mark: (taskId: string) => void; clear: (taskId: string) => void };

export type TaskUpdateBody = Parameters<typeof updateTask>[1];
export type TaskCreateBody = Parameters<typeof createTask>[0];

export function useTaskMutations(linger?: Linger) {
  const queryClient = useQueryClient();
  const patch = (fn: (wedding: Wedding) => Wedding) =>
    queryClient.setQueryData<Wedding | null>(overviewKeys.wedding, (prev) => (prev ? fn(prev) : prev));

  const toggle = useMutation({
    mutationFn: ({ task, done }: { task: WeddingTask; done: boolean }) =>
      updateTask(task.id, { status: done ? "TODO" : "DONE" }),
    onMutate: ({ task, done }) => {
      if (!done) linger?.mark(task.id);
      patch((wedding) => replaceTask(wedding, { ...task, status: done ? "TODO" : "DONE" }));
    },
    onSuccess: (updated, { done }) => {
      patch((wedding) => replaceTask(wedding, updated));
      if (done) linger?.clear(updated.id);
    },
    onError: (_err, { task, done }) => {
      if (!done) linger?.clear(task.id);
      patch((wedding) => replaceTask(wedding, task));
      haptics.error();
    },
  });

  const setAssignee = useMutation({
    mutationFn: ({ task, body }: { task: WeddingTask; body: { assignee: TaskAssignee; assigneeName: string | null } }) =>
      updateTask(task.id, body),
    onSuccess: (updated) => patch((wedding) => replaceTask(wedding, updated)),
    onError: () => haptics.error(),
  });

  const edit = useMutation({
    mutationFn: ({ task, body }: { task: WeddingTask; body: TaskUpdateBody }) => updateTask(task.id, body),
    onSuccess: (updated) => {
      patch((wedding) => replaceTask(wedding, updated));
      haptics.success();
    },
    onError: () => haptics.error(),
  });

  const create = useMutation({
    mutationFn: (body: TaskCreateBody) => createTask(body),
    onSuccess: (created) => {
      patch((wedding) => ({ ...wedding, tasks: [...wedding.tasks, created] }));
      haptics.success();
    },
    onError: () => haptics.error(),
  });

  const remove = useMutation({
    mutationFn: (task: WeddingTask) => deleteTask(task.id).then(() => task),
    onSuccess: (task) => {
      haptics.warning();
      patch((wedding) => removeTask(wedding, task.id));
    },
    onError: () => haptics.error(),
  });

  return {
    toggle,
    edit,
    create,
    remove,
    /** Відповідальний з меню; нічого не змінилося — запит не робимо. */
    assign(task: WeddingTask, assignee: TaskAssignee, name?: string | null) {
      const body = assigneePatch(task, assignee, name);
      if (body) setAssignee.mutate({ task, body });
    },
  };
}
