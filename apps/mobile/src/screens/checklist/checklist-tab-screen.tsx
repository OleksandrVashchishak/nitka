// Вкладка «Завдання»: список (ChecklistScreen) + форма «Додати / Редагувати завдання», меню задачі
// з відповідальним, видалення через ConfirmSheet, банери «Запросіть …» і «Розумне планування»
// (couple-checklist-page.tsx). Розумне планування — окремий екран стека (DECISIONS.md №11).
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";

import { createTaskBody, taskPlanCategory, updateTaskBody, type FormCategory } from "@/components/checklist/checklist";
import { SmartBanner } from "@/components/checklist/smart-banner";
import { showPartnerInvite } from "@/components/overview/overview";
import { EMPTY_TASK_FORM, taskEditForm, type TaskEditForm } from "@/components/overview/overview-tasks";
import { PartnerInviteBanner } from "@/components/overview/partner-invite-banner";
import { TaskFormSheet } from "@/components/overview/task-form-sheet";
import { taskMenuItems } from "@/components/overview/task-menu-items";
import { useOverviewFlag } from "@/components/overview/use-overview-flag";
import { useTaskMutations } from "@/components/overview/use-task-mutations";
import { useCoupleNames, weddingQueryKey } from "@/hooks/use-couple-names";
import { createPartnerInvite, getMyWedding, type Wedding, type WeddingTask } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { siteUrl } from "@/lib/site-url";
import { toast } from "@/lib/toast";
import { spacing } from "@/theme";
import { ActionSheet } from "@/ui/action-sheet";
import { ConfirmSheet } from "@/ui/confirm-sheet";

import { ChecklistScreen } from "./checklist-screen";

/** Форма: `null` — закрита, `"new"` — додати, задача — редагувати. */
type FormTarget = WeddingTask | "new" | null;

export function ChecklistTabScreen() {
  const { ownerName, partnerName } = useCoupleNames();
  const mutations = useTaskMutations();
  const wedding = useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });
  const [smartBannerDismissed] = useOverviewFlag("smart-banner-dismissed", wedding.data?.id ?? "");

  const [formTarget, setFormTarget] = useState<FormTarget>(null);
  const [form, setForm] = useState<TaskEditForm>(EMPTY_TASK_FORM);
  const [plan, setPlan] = useState<FormCategory | "">("");
  const [menuTask, setMenuTask] = useState<WeddingTask | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WeddingTask | null>(null);

  function openCreate() {
    setForm(EMPTY_TASK_FORM);
    setPlan("");
    setFormTarget("new");
  }

  function openEdit(task: WeddingTask, patch: Partial<TaskEditForm> = {}) {
    setForm({ ...taskEditForm(task), ...patch });
    setPlan(taskPlanCategory(task));
    setFormTarget(task);
  }

  function requestDelete(task: WeddingTask) {
    if (!task.isCustom) {
      toast.error("Шаблонну задачу видалити не можна");
      return;
    }
    setDeleteTarget(task);
  }

  function onSave() {
    if (!form.title.trim() || formTarget === null) return;
    const close = { onSuccess: () => setFormTarget(null) };
    if (formTarget === "new") mutations.create.mutate(createTaskBody(form, plan), close);
    else mutations.edit.mutate({ task: formTarget, body: updateTaskBody(formTarget, form, plan) }, close);
  }

  const editing = formTarget !== null && formTarget !== "new" ? formTarget : null;

  const sheets = (
    <>
      <TaskFormSheet
        open={formTarget !== null}
        title={editing ? "Редагувати завдання" : "Додати завдання"}
        withCategory
        planCategory={{ value: plan, onChange: setPlan }}
        form={form}
        titleEditable={!editing || editing.isCustom}
        ownerName={ownerName}
        partnerName={partnerName}
        saving={mutations.create.isPending || mutations.edit.isPending}
        onChange={setForm}
        onClose={() => setFormTarget(null)}
        onSave={onSave}
      />

      <ActionSheet
        open={menuTask !== null}
        onClose={() => setMenuTask(null)}
        title={menuTask?.title}
        testID="checklist-task-actions"
        items={
          menuTask
            ? taskMenuItems(menuTask, {
                ownerName,
                partnerName,
                onEdit: () => openEdit(menuTask),
                onDelete: () => requestDelete(menuTask),
                onAssign: (assignee) => mutations.assign(menuTask, assignee),
                onOther: () => openEdit(menuTask, { who: "other" }),
              })
            : []
        }
      />

      <ConfirmSheet
        open={deleteTarget !== null}
        title="Видалити завдання"
        description="Ви впевнені, що хочете видалити це завдання?"
        loading={mutations.remove.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) mutations.remove.mutate(deleteTarget, { onSuccess: () => setDeleteTarget(null) });
        }}
      />
    </>
  );

  return (
    <ChecklistScreen
      ownerName={ownerName}
      partnerName={partnerName}
      onAdd={openCreate}
      onSmartPlanning={() => router.push("/smart-planning")}
      showSmartPlanningButton={smartBannerDismissed === true}
      onToggle={(task, done) => mutations.toggle.mutate({ task, done })}
      onTaskMenu={setMenuTask}
      onEdit={openEdit}
      onDelete={requestDelete}
      inviteBanner={wedding.data ? <InviteBanner wedding={wedding.data} ownerName={ownerName} partnerName={partnerName} /> : null}
      smartBanner={wedding.data ? <ChecklistSmartBanner weddingId={wedding.data.id} /> : null}
      sheets={sheets}
    />
  );
}

/** «Запросіть …» — той самий прапорець «закрито», що й на Огляді (як ключ localStorage у вебі). */
function InviteBanner({ wedding, ownerName, partnerName }: { wedding: Wedding; ownerName: string; partnerName: string }) {
  const [dismissed, dismiss] = useOverviewFlag("invite-dismissed", wedding.id);
  const [busy, setBusy] = useState(false);
  // Поки прапорець не прочитаний зі сховища, банер не показуємо — щоб не блимав.
  if (dismissed !== false || !showPartnerInvite(wedding, false)) return null;

  async function onInvite() {
    setBusy(true);
    try {
      const invite = await createPartnerInvite();
      await Share.share({ message: siteUrl(invite.path) });
    } catch {
      haptics.error(); // тост помилки показує client-api
    } finally {
      setBusy(false);
    }
  }

  // Відступ до списку лише коли банер справді показано (закритий банер — без порожнього місця).
  return (
    <View style={styles.invite}>
      <PartnerInviteBanner
        ownerName={ownerName}
        partnerName={partnerName}
        busy={busy}
        onInvite={() => void onInvite()}
        onDismiss={dismiss}
      />
    </View>
  );
}

/** Банер розумного планування: поки не закрили хрестиком і план не складено. */
function ChecklistSmartBanner({ weddingId }: { weddingId: string }) {
  const [dismissed, dismiss] = useOverviewFlag("smart-banner-dismissed", weddingId);
  const [planDone] = useOverviewFlag("smart-plan-done", weddingId);
  if (dismissed !== false || planDone !== false) return null;
  return <SmartBanner onStart={() => router.push("/smart-planning")} onDismiss={dismiss} />;
}

const styles = StyleSheet.create({
  invite: { marginBottom: spacing.lg },
});
