// «Завдання» на Огляді (.cabinet-tasks-panel на мобілці: без картки, рядки задач, посилання).
// Меню задачі — ActionSheet (task-menu-items.tsx). Видалення — через ConfirmSheet.
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import type { Wedding, WeddingTask } from "@/lib/dashboard-api";
import { toast } from "@/lib/toast";
import { spacing } from "@/theme";
import { ActionSheet, type ActionSheetItem } from "@/ui/action-sheet";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { Text } from "@/ui/text";

import { CardLink } from "./card-link";
import { EMPTY_TASK_FORM, overviewTasks, taskEditBody, taskEditForm, type TaskEditForm } from "./overview-tasks";
import { taskMenuItems } from "./task-menu-items";
import { TaskFormSheet } from "./task-form-sheet";
import { TaskRow } from "./task-row";
import { useDoneLinger } from "./use-done-linger";
import { useTaskMutations } from "./use-task-mutations";

// Заголовок тримається списку (8 до задач), а від блоку вище його відсуває ще 16 поверх gap тіла.
const TITLE_TOP = spacing.xl;
const LIST_TOP = spacing.md;
const LINK_TOP = spacing.xl;
const LINK_BOTTOM = spacing.x3; // разом з gap тіла — 40 до наступного блоку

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
  const [form, setForm] = useState<TaskEditForm>(EMPTY_TASK_FORM);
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
    return taskMenuItems(task, {
      ownerName,
      partnerName,
      onEdit: () => openEdit(task),
      onDelete: () => requestDelete(task),
      onAssign: (assignee) => mutations.assign(task, assignee),
      onOther: () => openEdit(task, { who: "other" }),
    });
  }

  return (
    <View testID="overview-tasks">
      <View style={styles.head}>
        <Text variant="cardTitle" accessibilityRole="header">
          Завдання
        </Text>
        {firstState ? null : (
          <CardLink testID="overview-all-tasks" onPress={() => router.navigate("/checklist")}>
            Переглянути всі
          </CardLink>
        )}
      </View>
      <View style={firstState ? styles.list : styles.listWithLink}>
        {items.map(({ task, due, done }) => (
          <TaskRow
            key={task.id}
            task={task}
            due={due}
            done={done}
            ownerName={ownerName}
            partnerName={partnerName}
            onToggle={(item, isDone) => mutations.toggle.mutate({ task: item, done: isDone })}
            onMenu={setMenuTask}
            look={firstState ? "starter" : "overview"}
          />
        ))}
      </View>
      {firstState ? (
        // запускає дію — тому кнопка, а не синє посилання (посилання лише для «подивитись усе»)
        <View style={styles.cta}>
          <Button
            tone="ink"
            size="m"
            fullWidth
            testID="overview-smart-planning"
            onPress={() => {
              onStartSmartPlanning();
              // /checklist?smart=1 у вебі: візард над Завданнями, «назад» веде на Завдання
              router.navigate("/checklist");
              router.push("/smart-planning");
            }}
          >
            Розпочати розумне планування
          </Button>
        </View>
      ) : null}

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
          mutations.edit.mutate({ task: editTask, body: taskEditBody(editTask, form) }, { onSuccess: () => setEditTask(null) });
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
  head: {
    marginTop: TITLE_TOP,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  list: {
    marginTop: LIST_TOP,
  },
  cta: {
    marginTop: LINK_TOP,
    marginBottom: LINK_BOTTOM,
  },
  listWithLink: {
    marginTop: LIST_TOP,
    marginBottom: LINK_BOTTOM,
  },
});
