// Мутації витрат (onSave, onTogglePaid, onSetPayer, confirmDelete з budget-page.tsx). Кожна
// відповідь — увесь бюджет, тож кладемо її в кеш. Тост помилки показує client-api.
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { overviewKeys } from "@/components/overview/query-keys";
import { createBudgetItem, deleteBudgetItem, updateBudgetItem, type BudgetResponse } from "@/lib/budget-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";

import type { saveBody } from "./budget";
import { budgetKeys } from "./query-keys";

export function useBudgetMutations() {
  const queryClient = useQueryClient();
  const store = (response: BudgetResponse) => {
    queryClient.setQueryData(budgetKeys.page, response);
    queryClient.setQueryData(overviewKeys.budget, response);
  };
  const onError = () => haptics.error();

  const save = useMutation({
    mutationFn: ({ id, body }: { id: string | null; body: ReturnType<typeof saveBody> }) =>
      id ? updateBudgetItem(id, body) : createBudgetItem(body),
    onSuccess: (response, { id, body }) => {
      store(response);
      haptics.success();
      toast.success(id ? "Оновлено" : "Збережено", body.title);
    },
    onError,
  });

  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof updateBudgetItem>[1] }) =>
      updateBudgetItem(id, body),
    onSuccess: store,
    onError,
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteBudgetItem(id),
    onSuccess: (response) => {
      haptics.warning();
      store(response);
    },
    onError,
  });

  return { save, update, remove };
}
