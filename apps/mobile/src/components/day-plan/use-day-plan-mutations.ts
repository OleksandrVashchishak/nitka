// Кожна зміна пише весь план (PUT /api/day-plan), як persist у вебі: кеш оновлюється
// одразу, запити йдуть по черзі. Відмінність: у вебі невдалий запис лягає в localStorage,
// апка показує тост і перечитує план із сервера.
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { overviewKeys } from "@/components/overview/query-keys";
import { persistDayPlan, type DayPlanEvent } from "@/lib/day-plan";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";

import { dayPlanKeys } from "./query-keys";

export function useSaveDayPlan() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    scope: { id: "day-plan" },
    mutationFn: (events: DayPlanEvent[]) => persistDayPlan(events),
    onError: () => {
      haptics.error();
      toast.error("Не вдалося зберегти план дня"); // persistDayPlan тихий — тост показує екран
      return queryClient.invalidateQueries({ queryKey: dayPlanKeys.page });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: overviewKeys.dayPlan, exact: true }),
  });

  return (events: DayPlanEvent[]) => {
    void queryClient.cancelQueries({ queryKey: dayPlanKeys.page });
    queryClient.setQueryData(dayPlanKeys.page, events);
    mutation.mutate(events);
  };
}
