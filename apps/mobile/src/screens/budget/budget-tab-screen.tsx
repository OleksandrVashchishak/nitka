// Вкладка «Бюджет»: список (BudgetScreen) + форма витрати, меню рядка, видалення (крок 2.5).
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  emptyForm,
  formFromRow,
  payerBody,
  saveBody,
  togglePaidBody,
  validateForm,
  vendorDuplicateWarning,
  type BudgetFormState,
  type BudgetRowData,
  type Currency,
} from "@/components/budget/budget";
import { BudgetFormSheet } from "@/components/budget/budget-form-sheet";
import { budgetMenuItems } from "@/components/budget/budget-menu-items";
import { budgetKeys } from "@/components/budget/query-keys";
import { useBudgetMutations } from "@/components/budget/use-budget-mutations";
import { useCoupleNames } from "@/hooks/use-couple-names";
import { getBudget } from "@/lib/budget-api";
import { getVendorPipeline } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { ActionSheet } from "@/ui/action-sheet";
import { ConfirmSheet } from "@/ui/confirm-sheet";

import { BudgetScreen } from "./budget-screen";

export function BudgetTabScreen() {
  const { ownerName, partnerName } = useCoupleNames();
  const { save, update, remove } = useBudgetMutations();
  const budget = useQuery({ queryKey: budgetKeys.page, queryFn: getBudget });
  const vendorsQuery = useQuery({
    queryKey: budgetKeys.vendors,
    queryFn: () =>
      getVendorPipeline()
        .then((pipeline) => pipeline.manual)
        .catch(() => []),
  });
  const vendors = vendorsQuery.data ?? [];

  const [currency, setCurrency] = useState<Currency>("UAH");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<BudgetFormState>(() => emptyForm("UAH"));
  const [menuRow, setMenuRow] = useState<BudgetRowData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BudgetRowData | null>(null);

  function openCreate() {
    setForm(emptyForm(currency));
    setFormOpen(true);
  }

  function openEdit(row: BudgetRowData) {
    setForm(formFromRow(row, vendors));
    setFormOpen(true);
  }

  function onSave() {
    const error = validateForm(form);
    if (error) {
      haptics.error();
      toast.error(error);
      return;
    }
    save.mutate({ id: form.editingId, body: saveBody(form, vendors) }, { onSuccess: () => setFormOpen(false) });
  }

  const sheets = (
    <>
      <BudgetFormSheet
        open={formOpen}
        form={form}
        vendors={vendors}
        warning={vendorDuplicateWarning(form, vendors, budget.data?.items ?? [])}
        ownerName={ownerName}
        partnerName={partnerName}
        saving={save.isPending}
        onChange={setForm}
        onClose={() => setFormOpen(false)}
        onSave={onSave}
      />

      <ActionSheet
        open={menuRow !== null}
        onClose={() => setMenuRow(null)}
        title={menuRow?.title}
        testID="budget-actions"
        items={
          menuRow
            ? budgetMenuItems(menuRow, {
                ownerName,
                partnerName,
                busy: update.isPending,
                onEdit: () => openEdit(menuRow),
                onTogglePaid: () => update.mutate({ id: menuRow.id, body: togglePaidBody(menuRow) }),
                onDelete: () => setDeleteTarget(menuRow),
                onPayer: (payer) => {
                  const body = payerBody(menuRow, payer);
                  if (body) update.mutate({ id: menuRow.id, body });
                },
              })
            : []
        }
      />

      <ConfirmSheet
        open={deleteTarget !== null}
        title="Видалити витрату"
        description="Ви впевнені, що хочете видалити цю витрату?"
        loading={remove.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
        }}
      />
    </>
  );

  return (
    <BudgetScreen
      ownerName={ownerName}
      partnerName={partnerName}
      currency={currency}
      onCurrencyChange={setCurrency}
      onAdd={openCreate}
      onMenu={setMenuRow}
      onEdit={openEdit}
      onDelete={setDeleteTarget}
      sheets={sheets}
    />
  );
}
