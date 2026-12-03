// Дошки з сервера (спільні з вебом і партнером). Зміна застосовується до щойно
// перечитаного списку, щоб не затерти те, що тим часом додали з іншого пристрою;
// мутації йдуть по черзі (scope).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { haptics } from "@/lib/haptics";
import { getInspirationBoards, putInspirationBoards } from "@/lib/inspiration-api";
import { defaultInspirationBoards, type InspirationBoard } from "@/lib/inspiration-boards";

import type { BoardsChange } from "./inspiration";

export const inspirationKeys = {
  boards: ["inspiration", "boards"] as const,
};

async function fetchBoards(): Promise<InspirationBoard[]> {
  const { boards } = await getInspirationBoards();
  return boards ?? defaultInspirationBoards();
}

export function useInspirationBoards() {
  return useQuery({ queryKey: inspirationKeys.boards, queryFn: fetchBoards });
}

export function useChangeBoards() {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: "inspiration" },
    mutationFn: async (change: BoardsChange) => {
      const next = change(await fetchBoards());
      await putInspirationBoards(next);
      return next;
    },
    onSuccess: (boards) => queryClient.setQueryData(inspirationKeys.boards, boards),
    onError: () => {
      haptics.error();
      void queryClient.invalidateQueries({ queryKey: inspirationKeys.boards });
    },
  });
}
