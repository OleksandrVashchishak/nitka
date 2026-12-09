// Вкладка «Гості»: список (GuestsScreen) + створення / редагування / видалення (крок 1.6).
// Меню рядка — шторка дій з тими самими пунктами, що контекстне меню вебу.
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import {
  buildSavePlan,
  emptyForm,
  formFromGuest,
  validateForm,
  VALIDATION_MESSAGES,
  type GuestFormState,
} from "@/components/guests/guest-form";
import { GuestFormSheet } from "@/components/guests/guest-form-sheet";
import { guestsQueryKey } from "@/components/guests/query-keys";
import { useGuestMutations } from "@/components/guests/use-guest-mutations";
import { useCoupleNames } from "@/hooks/use-couple-names";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import type { Guest, GuestListResponse } from "@/lib/guests-api";
import { toast } from "@/lib/toast";
import { cabinet } from "@/theme";
import { ActionSheet } from "@/ui/action-sheet";
import { ConfirmSheet } from "@/ui/confirm-sheet";

import { GuestsScreen } from "./guests-screen";

export function GuestsTabScreen() {
  const queryClient = useQueryClient();
  const { ownerName, partnerName } = useCoupleNames();
  const { save, remove, setSide } = useGuestMutations();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<GuestFormState>(emptyForm);
  const [menuGuest, setMenuGuest] = useState<Guest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Guest | null>(null);

  const guests = () => queryClient.getQueryData<GuestListResponse>(guestsQueryKey)?.guests ?? [];

  function openCreate() {
    setForm(emptyForm());
    setFormOpen(true);
  }

  function openEdit(guest: Guest) {
    setForm(formFromGuest(guest, guests()));
    setFormOpen(true);
  }

  function onSave() {
    const error = validateForm(form);
    if (error) {
      haptics.error();
      toast.error(VALIDATION_MESSAGES[error]);
      return;
    }
    save.mutate(buildSavePlan(form, guests()), { onSuccess: () => setFormOpen(false) });
  }

  const sheets = (
    <>
      <GuestFormSheet
        open={formOpen}
        form={form}
        onChange={setForm}
        ownerName={ownerName}
        partnerName={partnerName}
        saving={save.isPending}
        onSave={onSave}
        onClose={() => setFormOpen(false)}
      />

      <ActionSheet
        open={menuGuest !== null}
        onClose={() => setMenuGuest(null)}
        title={menuGuest?.name}
        testID="guest-actions"
        items={
          menuGuest
            ? [
                { key: "edit", label: "Редагувати", icon: <EditIcon />, onPress: () => openEdit(menuGuest) },
                {
                  key: "delete",
                  label: "Видалити",
                  icon: <TrashIcon color={cabinet.danger} />,
                  danger: true,
                  onPress: () => setDeleteTarget(menuGuest),
                },
                { kind: "divider", key: "d1" },
                { kind: "label", key: "side-label", label: "З чиєї сторони" },
                {
                  key: "side-BRIDE",
                  label: ownerName,
                  icon: <ResponsibleAvatar name={ownerName} tone="owner" />,
                  active: menuGuest.side === "BRIDE",
                  onPress: () => menuGuest.side !== "BRIDE" && setSide.mutate({ guest: menuGuest, side: "BRIDE" }),
                },
                {
                  key: "side-GROOM",
                  label: partnerName,
                  icon: <ResponsibleAvatar name={partnerName} tone="partner" />,
                  active: menuGuest.side === "GROOM",
                  onPress: () => menuGuest.side !== "GROOM" && setSide.mutate({ guest: menuGuest, side: "GROOM" }),
                },
                {
                  key: "side-BOTH",
                  label: "Обоє",
                  active: menuGuest.side === "BOTH",
                  onPress: () => menuGuest.side !== "BOTH" && setSide.mutate({ guest: menuGuest, side: "BOTH" }),
                },
              ]
            : []
        }
      />

      <ConfirmSheet
        open={deleteTarget !== null}
        title="Видалити гостя"
        description={deleteTarget ? `Ви впевнені, що хочете видалити «${deleteTarget.name}»?` : ""}
        loading={remove.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          remove.mutate(deleteTarget, { onSettled: () => setDeleteTarget(null) });
        }}
      />
    </>
  );

  return (
    <GuestsScreen onAdd={openCreate} onGuestMenu={setMenuGuest} onEdit={openEdit} onDelete={setDeleteTarget} sheets={sheets} />
  );
}
