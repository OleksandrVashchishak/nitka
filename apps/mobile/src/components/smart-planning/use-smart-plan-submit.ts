// Збереження плану у вкладку «Завдання» — як onSmartPlanComplete у couple-checklist-page.tsx:
// пакетне створення (сервер пропускає дублі за templateId), стартова задача стає виконаною,
// прапорці «план складено» / «розумне планування розпочато», тост з кількістю.
// Запит тихий (silent), тож тост помилки показуємо тут, як у вебі.
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { enableOverviewFlag } from "@/components/overview/use-overview-flag";
import { weddingQueryKey } from "@/hooks/use-couple-names";
import { createSmartPlanTasks, updateTask, type Wedding, type WeddingTask } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { pluralTasks, type PlanTask } from "@/lib/smart-planning";
import { toast } from "@/lib/toast";

import { findOpenStarterTask, planTaskBodies } from "./smart-plan";

export function useSmartPlanSubmit(wedding: Wedding, onDone: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (plan: PlanTask[]) => {
      const created = await createSmartPlanTasks(planTaskBodies(plan));
      const starter = findOpenStarterTask(wedding.tasks);
      let starterDone: WeddingTask | null = null;
      if (starter) {
        try {
          starterDone = await updateTask(starter.id, { status: "DONE" });
        } catch {
          // як у вебі: план уже збережено, стартова задача — не критично
        }
      }
      return { created, starterDone };
    },
    onSuccess: ({ created, starterDone }) => {
      queryClient.setQueryData<Wedding | null>(weddingQueryKey, (prev) =>
        prev
          ? {
              ...prev,
              tasks: [...prev.tasks.map((task) => (task.id === starterDone?.id ? starterDone : task)), ...created],
            }
          : prev,
      );
      enableOverviewFlag(queryClient, "smart-plan-done", wedding.id);
      enableOverviewFlag(queryClient, "smart-planning", wedding.id);
      haptics.success();
      toast.success(created.length > 0 ? `Додано ${created.length} ${pluralTasks(created.length)}` : "План оновлено");
      onDone();
    },
    onError: (err) => {
      haptics.error();
      toast.error(err instanceof Error ? err.message : "Не вдалося додати завдання");
    },
  });
}
