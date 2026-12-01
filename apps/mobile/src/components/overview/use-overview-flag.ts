// Прапорці Огляду на весілля, що переживають перезапуск: «банер запрошення закрито»,
// «розумне планування розпочато». У вебі — localStorage з тими самими назвами ключів
// (couple-overview.tsx: inviteDismissKey, smartPlanningKey), тут — сховище апки.
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getItem, setItem } from "@/lib/storage";

export type OverviewFlag = "invite-dismissed" | "smart-planning";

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
    queryClient.setQueryData(queryKey, true);
    void setItem(storageKey(flag, weddingId), "1");
  }

  return [data, enable] as const;
}
