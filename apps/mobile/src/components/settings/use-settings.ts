// Дані Налаштувань: весілля (спільний кеш з Оглядом і Гостями) і збереження його полів.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { weddingQueryKey } from "@/hooks/use-couple-names";
import { getMyWedding, upsertWedding, type Wedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";

import { weddingPatchPayload, type WeddingPatch } from "./settings";

export function useWedding() {
  return useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });
}

/** persistWeddingPatch вебу. `success` — тост після збереження («Імʼя збережено»…). */
export function useWeddingPatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { patch: WeddingPatch; success?: string }) => {
      const wedding = queryClient.getQueryData<Wedding | null>(weddingQueryKey) ?? (await getMyWedding());
      if (!wedding) throw new Error("Весілля не знайдено");
      return upsertWedding(weddingPatchPayload(wedding, input.patch));
    },
    onSuccess: (updated, input) => {
      queryClient.setQueryData<Wedding | null>(weddingQueryKey, updated);
      if (input.success) {
        haptics.success();
        toast.success(input.success);
      }
    },
    onError: () => haptics.error(), // тост помилки показує client-api
  });
}

/** Після змін, що зачіпають інші екрани (партнер, фото), — оновити їхні дані. */
export function useRefreshWedding() {
  const queryClient = useQueryClient();
  return (wedding: Wedding) => queryClient.setQueryData<Wedding | null>(weddingQueryKey, wedding);
}
