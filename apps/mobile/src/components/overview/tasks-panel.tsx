// «Завдання» на Огляді (.cabinet-tasks-panel на мобілці: без картки, рядки задач, посилання).
// Меню задачі у вебі — контекстне меню (cabinet-context-menu + task-assignee-menu.tsx);
// тут — ActionSheet: «Редагувати», «Видалити», «Хто відповідальний:». «Хтось інший» відкриває
// форму з полем імені (у вебі — поле прямо в меню). Видалення — через ConfirmSheet.
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import type { Wedding, WeddingTask } from "@/lib/dashboard-api";
import { toast } from "@/lib/toast";
import { cabinet, spacing } from "@/theme";
import { ActionSheet, type ActionSheetItem } from "@/ui/action-sheet";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { Text } from "@/ui/text";

import { CardLink } from "./card-link";
import { overviewTasks, taskAssignee, taskEditForm, type TaskEditForm } from "./overview-tasks";
import { TaskFormSheet } from "./task-form-sheet";
import { TaskRow } from "./task-row";
import { useDoneLinger } from "./use-done-linger";
import { useTaskMutations } from "./use-task-mutations";

const LIST_TOP = 22; // .cabinet-task-list { margin-top: 22px }
const LINK_TOP = spacing.xl;
const LINK_BOTTOM = 25; // .cabinet-panel-link на мобілці
const AVATARS_GAP = 10; // .cabinet-ctx-menu-avatars

type Props = {
  wedding: Wedding;
  ownerName: string;
  partnerName: string;
  /** «Розпочати розумне планування» замість «Переглянути всі завдання» */
  firstState: boolean;
  onStartSmartPlanning: () => void;
};

export function TasksPanel({ wedding, ownerName, partnerName, firstState, onStartSmartPlanning }: Props) {
  const linger = useDoneLinger(wedding.id);
  const mutations = useTaskMutations(linger);
  const [menuTask, setMenuTask] = useState<WeddingTask | null>(null);
  const [editTask, setEditTask] = useState<WeddingTask | null>(null);
  const [form, setForm] = useState<TaskEditForm>({ title: "", due: "", who: "none", otherName: "" });
  const [deleteTarget, setDeleteTarget] = useState<WeddingTask | null>(null);

  const items = overviewTasks(wedding.tasks, linger.linger);

  function openEdit(task: WeddingTask, patch: Partial<TaskEditForm> = {}) {
    setForm({ ...taskEditForm(task), ...patch });
    setEditTask(task);
  }

  function requestDelete(task: WeddingTask) {
    if (!task.isCustom) {
      toast.error("Шаблонну задачу видалити не можна");
      return;
    }
    setDeleteTarget(task);
  }

  function menuItems(task: WeddingTask): ActionSheetItem[] {
    const who = taskAssignee(task);
    return [
      { key: "edit", label: "Редагувати", icon: <EditIcon />, onPress: () => openEdit(task) },
      { key: "delete", label: "Видалити", icon: <TrashIcon color={cabinet.danger} />, danger: true, onPress: () => requestDelete(task) },
      { kind: "divider", key: "d1" },
      { kind: "label", key: "who", label: "Хто відповідальний:" },
      {
        key: "owner",
        label: ownerName,
        icon: <ResponsibleAvatar name={ownerName} tone="owner" />,
        active: who === "owner",
        onPress: () => mutations.assign(task, "owner"),
      },
      {
        key: "partner",
        label: partnerName,
        icon: <ResponsibleAvatar name={partnerName} tone="partner" />,
        active: who === "partner",
        onPress: () => mutations.assign(task, "partner"),
      },
      {
        key: "both",
        label: "Обоє",
        icon: (
          <View style={styles.avatars}>
            <ResponsibleAvatar name={partnerName} tone="partner" />
            <ResponsibleAvatar name={ownerName} tone="owner" />
          </View>
        ),
        active: who === "both",
        onPress: () => mutations.assign(task, "both"),
      },
      { key: "none", label: "Ніхто", active: who === "none", onPress: () => mutations.assign(task, "none") },
      { key: "other", label: "Хтось інший", active: who === "other", onPress: () => openEdit(task, { who: "other" }) },
    ];
  }

  return (
    <View testID="overview-tasks">
      <Text variant="cardTitle" accessibilityRole="header">
        Завдання
      </Text>
      <View style={styles.list}>
        {items.map(({ task, due, done }, index) => (
          <TaskRow
            key={task.id}
            task={task}
            due={due}
            done={done}
            last={index === items.length - 1}
            ownerName={ownerName}
            partnerName={partnerName}
            onToggle={(item, isDone) => mutations.toggle.mutate({ task: item, done: isDone })}
            onMenu={setMenuTask}
          />
        ))}
      </View>
      {firstState ? (
        <CardLink
          style={styles.link}
          testID="overview-smart-planning"
          onPress={() => {
            onStartSmartPlanning();
            // /checklist?smart=1 у вебі: візард над Завданнями, «назад» веде на Завдання
            router.navigate("/checklist");
            router.push("/smart-planning");
          }}
        >
          Розпочати розумне планування
        </CardLink>
      ) : (
        <CardLink style={styles.link} testID="overview-all-tasks" onPress={() => router.navigate("/checklist")}>
          Переглянути всі завдання
        </CardLink>
      )}

      <ActionSheet
        open={menuTask !== null}
        onClose={() => setMenuTask(null)}
        title={menuTask?.title}
        items={menuTask ? menuItems(menuTask) : []}
        testID="overview-task-actions"
      />

      <TaskFormSheet
        open={editTask !== null}
        form={form}
        titleEditable={Boolean(editTask?.isCustom)}
        ownerName={ownerName}
        partnerName={partnerName}
        saving={mutations.edit.isPending}
        onChange={setForm}
        onClose={() => setEditTask(null)}
        onSave={() => {
          if (!editTask || !form.title.trim()) return;
          mutations.edit.mutate({ task: editTask, form }, { onSuccess: () => setEditTask(null) });
        }}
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
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: LIST_TOP,
  },
  link: {
    marginTop: LINK_TOP,
    marginBottom: LINK_BOTTOM,
    alignSelf: "flex-start",
  },
  avatars: {
    flexDirection: "row",
    alignItems: "center",
    gap: AVATARS_GAP,
  },
});
