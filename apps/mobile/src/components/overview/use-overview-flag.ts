// Прапорці Огляду на весілля, що переживають перезапуск: «банер запрошення закрито»,
// «розумне планування розпочато». У вебі — localStorage з тими самими назвами ключів
// (couple-overview.tsx: inviteDismissKey, smartPlanningKey), тут — сховище апки.
// «smart-plan-done» — план складено (smartPlanDoneKey у вебі): ховає банер розумного планування на Завданнях.
// «smart-banner-dismissed» — банер розумного планування на Завданнях закрито хрестиком (smartBannerKey).
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { getItem, setItem } from "@/lib/storage";

export type OverviewFlag = "invite-dismissed" | "smart-planning" | "smart-plan-done" | "smart-banner-dismissed";

/** Увімкнути прапорець поза компонентом, що його читає (кінець розумного планування). */
export function enableOverviewFlag(queryClient: QueryClient, flag: OverviewFlag, weddingId: string) {
  queryClient.setQueryData(["overview-flag", flag, weddingId], true);
  void setItem(storageKey(flag, weddingId), "1");
}

// SecureStore дозволяє в ключах лише літери, цифри та «.-_».
function storageKey(flag: OverviewFlag, weddingId: string) {
  return `fata.dashboard.${flag}.${weddingId.replace(/[^\w.-]/g, "_")}`;
}

/** [увімкнено, увімкнути]. Поки сховище не прочитане — `undefined`. */
export function useOverviewFlag(flag: OverviewFlag, weddingId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["overview-flag", flag, weddingId] as const;
  const { data } = useQuery({
    queryKey,
    queryFn: async () => (await getItem(storageKey(flag, weddingId))) === "1",
    staleTime: Infinity,
  });

  function enable() {
    enableOverviewFlag(queryClient, flag, weddingId);
  }

  return [data, enable] as const;
}
