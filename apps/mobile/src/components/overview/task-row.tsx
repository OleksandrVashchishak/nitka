// Рядок задачі на Огляді (.cabinet-task-row, @media max-width: 480px): чекбокс; у першому рядку
// назва, відповідальний і «…», у другому — тег категорії й дата.
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { TaskResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import { MoreIcon } from "@/icons/list-icons";
import { cabinetCategoryMeta, resolveCabinetCategory, type CabinetCategoryTone } from "@/lib/cabinet-categories";
import type { WeddingTask } from "@/lib/dashboard-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Checkbox } from "@/ui/checkbox";
import { Text } from "@/ui/text";

import { formatTaskDate, taskAssignee, taskDateTone } from "./overview-tasks";

const ROW_MIN_HEIGHT = 52;
const ROW_GAP = 3; // margin-bottom між рядками
const CHECKBOX_TOP = 1; // .cabinet-task-row > .fata-checkbox { margin-top: 1px }
const TAG_PADDING_V = 4;
const HAIRLINE = 1;
const HIT_SLOP = 12;

const TAG_TONE: Record<CabinetCategoryTone, { background: string; color: string }> = {
  lilac: { background: cabinet.tagLilac, color: cabinet.tagLilacText },
  blue: { background: cabinet.tagBlue, color: cabinet.tagBlueText },
  orange: { background: cabinet.tagOrange, color: cabinet.tagOrangeText },
  gray: { background: cabinet.tagGray, color: cabinet.tagGrayText },
};

type TaskRowProps = {
  task: WeddingTask;
  due: string | null;
  done: boolean;
  last: boolean;
  ownerName: string;
  partnerName: string;
  onToggle: (task: WeddingTask, done: boolean) => void;
  onMenu: (task: WeddingTask) => void;
};

export const TaskRow = memo(function TaskRow({ task, due, done, last, ownerName, partnerName, onToggle, onMenu }: TaskRowProps) {
  const category = cabinetCategoryMeta(resolveCabinetCategory(task.categorySlug, task.title));
  const tag = TAG_TONE[category.tone];
  const tone = taskDateTone(due, done);

  return (
    <View style={[styles.row, last && styles.last]} testID={`overview-task-${task.id}`}>
      <View style={styles.checkbox}>
        <Checkbox
          checked={done}
          accessibilityLabel={done ? "Повернути в роботу" : "Виконано"}
          onCheckedChange={() => onToggle(task, done)}
          testID={`overview-task-check-${task.id}`}
        />
      </View>
      <View style={styles.body}>
        <View style={styles.line}>
          <Text variant="taskTitle" numberOfLines={1} color={done ? cabinet.taskDone : cabinet.text} style={styles.title}>
            {task.title}
          </Text>
          <TaskResponsibleAvatar
            who={taskAssignee(task)}
            ownerName={ownerName}
            partnerName={partnerName}
            otherName={task.assigneeName}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Меню завдання: ${task.title}`}
            hitSlop={HIT_SLOP}
            testID={`overview-task-menu-${task.id}`}
            onPress={() => onMenu(task)}
          >
            <MoreIcon />
          </Pressable>
        </View>
        <View style={styles.line}>
          <View style={[styles.tag, { backgroundColor: tag.background }]}>
            <Text variant="tag" color={tag.color} numberOfLines={1}>
              {category.label}
            </Text>
          </View>
          {due ? (
            <Text
              variant="taskDate"
              color={done ? cabinet.taskDone : tone === "normal" ? cabinet.textFaint : brand.blaze}
              style={styles.date}
            >
              {formatTaskDate(due)}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    minHeight: ROW_MIN_HEIGHT,
    padding: spacing.lg,
    marginBottom: ROW_GAP,
    borderRadius: radii.xs,
    borderBottomWidth: HAIRLINE,
    borderBottomColor: cabinet.taskRowBorder,
    backgroundColor: cabinet.surface,
  },
  last: {
    borderBottomWidth: 0,
  },
  checkbox: {
    marginTop: CHECKBOX_TOP,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  title: {
    flex: 1,
  },
  tag: {
    flexShrink: 1,
    paddingVertical: TAG_PADDING_V,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
  },
  date: {
    marginLeft: "auto",
  },
});
