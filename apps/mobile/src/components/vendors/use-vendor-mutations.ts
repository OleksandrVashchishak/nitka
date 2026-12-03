// Мутації сторінки (onSubmit, savePlan, removeCategory, confirmDelete з вебу). Після зміни
// підрядників перечитуємо всі запити pipeline і бюджет (сервер синхронізує витрати).
// Тости помилок і «додано / видалено» показує client-api.
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { budgetKeys } from "@/components/budget/query-keys";
import { overviewKeys } from "@/components/overview/query-keys";
import {
  createExternalVendor,
  removeExternalVendor,
  saveVendorPlan,
  updateExternalVendor,
  type VendorPipeline,
} from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";

import { vendorKeys } from "./query-keys";
import type { saveBody } from "./vendors";

export function useVendorMutations() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: budgetKeys.page });
    void queryClient.invalidateQueries({ queryKey: overviewKeys.budget, exact: true });
    return queryClient.invalidateQueries({ queryKey: vendorKeys.all });
  };
  const currentPlan = () => queryClient.getQueryData<VendorPipeline>(vendorKeys.page)?.plan ?? [];
  const storePlan = (plan: string[]) =>
    queryClient.setQueryData<VendorPipeline>(vendorKeys.page, (old) => (old ? { ...old, plan } : old));
  const onError = () => haptics.error();

  const save = useMutation({
    mutationFn: async ({ id, body }: { id: string | null; body: ReturnType<typeof saveBody> }) => {
      if (id) {
        await updateExternalVendor(id, body);
        return;
      }
      await createExternalVendor(body);
      const plan = currentPlan();
      if (!plan.includes(body.category)) storePlan((await saveVendorPlan([...plan, body.category])).plan);
    },
    onSuccess: (_, { id }) => {
      haptics.success();
      if (id) toast.success("Підрядника оновлено");
      return refresh();
    },
    onError,
  });

  const savePlan = useMutation({
    mutationFn: (categories: string[]) => saveVendorPlan(categories),
    onSuccess: ({ plan }) => {
      storePlan(plan);
      haptics.success();
      toast.success("Список підрядників збережено");
      return refresh();
    },
    onError,
  });

  const removeType = useMutation({
    mutationFn: (slug: string) => saveVendorPlan(currentPlan().filter((s) => s !== slug)),
    onSuccess: ({ plan }) => {
      storePlan(plan);
      haptics.warning();
      return refresh();
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: (id: string) => removeExternalVendor(id),
    onSuccess: () => {
      haptics.warning();
      return refresh();
    },
    onError,
  });

  return { save, savePlan, removeType, remove };
}
