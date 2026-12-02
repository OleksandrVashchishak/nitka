// Пункти меню задачі (ActionSheet) — Огляд і Завдання. Еталон — cabinet-context-menu +
// task-assignee-menu.tsx: «Редагувати», «Видалити», «Хто відповідальний:». «Хтось інший»
// відкриває форму з полем імені (у вебі — поле прямо в меню).
import { StyleSheet, View } from "react-native";

import { ResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import type { TaskAssignee, WeddingTask } from "@/lib/dashboard-api";
import { cabinet } from "@/theme";
import type { ActionSheetItem } from "@/ui/action-sheet";

import { taskAssignee } from "./overview-tasks";

const AVATARS_GAP = 10; // .cabinet-ctx-menu-avatars

type TaskMenuOptions = {
  ownerName: string;
  partnerName: string;
  onEdit: () => void;
  onDelete: () => void;
  onAssign: (assignee: TaskAssignee) => void;
  /** «Хтось інший» — форма з полем імені */
  onOther: () => void;
};

export function taskMenuItems(task: WeddingTask, o: TaskMenuOptions): ActionSheetItem[] {
  const who = taskAssignee(task);
  return [
    { key: "edit", label: "Редагувати", icon: <EditIcon />, onPress: o.onEdit },
    { key: "delete", label: "Видалити", icon: <TrashIcon color={cabinet.danger} />, danger: true, onPress: o.onDelete },
    { kind: "divider", key: "d1" },
    { kind: "label", key: "who", label: "Хто відповідальний:" },
    {
      key: "owner",
      label: o.ownerName,
      icon: <ResponsibleAvatar name={o.ownerName} tone="owner" />,
      active: who === "owner",
      onPress: () => o.onAssign("owner"),
    },
    {
      key: "partner",
      label: o.partnerName,
      icon: <ResponsibleAvatar name={o.partnerName} tone="partner" />,
      active: who === "partner",
      onPress: () => o.onAssign("partner"),
    },
    {
      key: "both",
      label: "Обоє",
      icon: (
        <View style={styles.avatars}>
          <ResponsibleAvatar name={o.partnerName} tone="partner" />
          <ResponsibleAvatar name={o.ownerName} tone="owner" />
        </View>
      ),
      active: who === "both",
      onPress: () => o.onAssign("both"),
    },
    { key: "none", label: "Ніхто", active: who === "none", onPress: () => o.onAssign("none") },
    { key: "other", label: "Хтось інший", active: who === "other", onPress: o.onOther },
  ];
}

const styles = StyleSheet.create({
  avatars: {
    flexDirection: "row",
    alignItems: "center",
    gap: AVATARS_GAP,
  },
});
