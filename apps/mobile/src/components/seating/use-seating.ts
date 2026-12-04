// Дані розсадки: чернетка і план з GET /api/seating (Postgres, як у вебі), збереження чернетки візарда.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { haptics } from "@/lib/haptics";
import {
  clearSeatingPlan,
  getSeating,
  saveSeatingDraft,
  type SeatingDraftPayload,
  type SeatingMineResponse,
} from "@/lib/seating-api";
import { toast } from "@/lib/toast";

export const seatingQueryKey = ["seating"] as const;

export function useSeating() {
  return useQuery({ queryKey: seatingQueryKey, queryFn: getSeating });
}

/**
 * Збереження чернетки з візарда (finishWizard у couple-seating-page.tsx).
 * Якщо чернетка вже була, візард перезбирає розсадку: старий план видаляється.
 * Запити тихі (silent), тому тост помилки показуємо тут, як веб.
 */
export function useSaveSeatingDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ draft, rebuild }: { draft: SeatingDraftPayload; rebuild: boolean }) => {
      await saveSeatingDraft(draft);
      if (rebuild) await clearSeatingPlan().catch(() => undefined);
      return { draft, rebuild };
    },
    onSuccess: ({ draft, rebuild }) => {
      queryClient.setQueryData<SeatingMineResponse>(seatingQueryKey, (prev) =>
        prev ? { ...prev, draft, plan: rebuild ? null : prev.plan } : prev,
      );
      if (rebuild) toast.success("Оновлено", "План перезібрано за новими групами");
      else toast.success("Розсадку зібрано", "Можна правити місця на плані");
    },
    onError: (error) => {
      haptics.error();
      toast.error(error instanceof Error ? error.message : "Не збережено");
    },
  });
}
