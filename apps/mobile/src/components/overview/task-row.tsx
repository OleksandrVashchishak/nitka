// Рядок задачі на Огляді й на Завданнях (.cabinet-task-row, @media max-width: 480px): чекбокс; у першому рядку
// назва, відповідальний і «…», у другому — тег категорії й дата.
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { TaskResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import { MoreIcon } from "@/icons/list-icons";
import {
  cabinetCategoryMeta,
  resolveCabinetCategory,
  type CabinetCategoryTone,
} from "@/lib/cabinet-categories";
import type { WeddingTask } from "@/lib/dashboard-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Checkbox } from "@/ui/checkbox";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { isUncategorizedStarter, taskCategoryTag } from "@/components/checklist/checklist";
import { formatTaskDate, taskAssignee, taskDateTone } from "./overview-tasks";

const ROW_MIN_HEIGHT = 52;
export const TASK_ROW_GAP = 3; // margin-bottom між рядками
const OVERVIEW_ROW_GAP = 4; // Figma mobile-dashboard: Tasks_List gap 4
const STARTER_PADDING_V = 14;
const CHECKBOX_TOP = 1; // .cabinet-task-row > .fata-checkbox { margin-top: 1px }
const TAG_PADDING_V = 4;
const HIT_SLOP = 12;

const TAG_TONE: Record<
  CabinetCategoryTone,
  { background: string; color: string }
> = {
  lilac: { background: cabinet.tagLilac, color: cabinet.tagLilacText },
  blue: { background: cabinet.tagBlue, color: cabinet.tagBlueText },
  orange: { background: cabinet.tagOrange, color: cabinet.tagOrangeText },
  gray: { background: cabinet.tagGray, color: cabinet.tagGrayText },
};

type TaskRowProps = {
  task: WeddingTask;
  due: string | null;
  done: boolean;
  ownerName: string;
  partnerName: string;
  onToggle: (task: WeddingTask, done: boolean) => void;
  onMenu: (task: WeddingTask) => void;
  /** Префікс testID: `overview-task` (Огляд) або `checklist-task` (Завдання) */
  testIDPrefix?: string;
  /** Скільки днів дата вважається «скоро» (Огляд — 14, Завдання — 30) */
  soonDays?: number;
  /** Відступ під рядком; у списку зі свайпом — false (відступ дає список, інакше в щілині видно кнопки свайпу) */
  spaced?: boolean;
  /**
   * Вигляд за Figma mobile-dashboard: `overview` — відступи 12/16, без лінії між рядками;
   * `starter` — стартові задачі: один рядок без тегу, вищий, з тінню.
   */
  look?: "list" | "overview" | "starter";
};

export const TaskRow = memo(function TaskRow({
  task,
  due,
  done,
  ownerName,
  partnerName,
  onToggle,
  onMenu,
  testIDPrefix = "overview-task",
  soonDays,
  spaced = true,
  look = "list",
}: TaskRowProps) {
  const onOverview = look !== "list";
  // Завдання: ті самі категорії, що у формі й фільтрі; Огляд лишається з категоріями кабінету.
  const categoryId = resolveCabinetCategory(task.categorySlug, task.title);
  const cabinetMeta = cabinetCategoryMeta(categoryId);
  const listTag = onOverview ? null : taskCategoryTag(task);
  // Стартові задачі (список, гості, витрати) без обраної категорії — без тега «Інше».
  const showTag = onOverview || !isUncategorizedStarter(task.categorySlug);
  const category = { label: listTag ? listTag.label : cabinetMeta.label };
  // Завдання: свій колір у кожної категорії; Огляд — тони категорій кабінету («Інше» бузкове).
  const tag = listTag ? listTag.colors : TAG_TONE[categoryId === "other" ? "lilac" : cabinetMeta.tone];
  const tone = taskDateTone(due, done, undefined, soonDays);

  return (
    <View
      style={[
        styles.row,
        spaced && (onOverview ? styles.spacedOverview : styles.spaced),
        onOverview && styles.overview,
        look === "starter" && styles.starter,
      ]}
      testID={`${testIDPrefix}-${task.id}`}
    >
      <View style={styles.checkbox}>
        <Checkbox
          checked={done}
          accessibilityLabel={done ? "Повернути в роботу" : "Виконано"}
          onCheckedChange={() => onToggle(task, done)}
          testID={`${testIDPrefix}-check-${task.id}`}
        />
      </View>
      <View style={styles.body}>
        <View style={styles.line}>
          <Text
            variant="taskTitle"
            numberOfLines={1}
            color={done ? cabinet.taskDone : cabinet.text}
            style={styles.title}
          >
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
            testID={`${testIDPrefix}-menu-${task.id}`}
            onPress={() => onMenu(task)}
          >
            <MoreIcon />
          </Pressable>
        </View>
        {look === "starter" ? null : (
          <View style={[styles.line, onOverview && styles.metaOverview]}>
            {showTag ? (
              <View style={[styles.tag, { backgroundColor: tag.background }]}>
                <Text variant="tag" color={tag.color} numberOfLines={1}>
                  {category.label}
                </Text>
              </View>
            ) : null}
            {due ? (
              <Text
                variant="taskDate"
                color={
                  done
                    ? cabinet.taskDone
                    : tone === "overdue"
                      ? brand.blaze
                      : cabinet.textMuted
                }
              >
                {formatTaskDate(due)}
              </Text>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.ml,
    minHeight: ROW_MIN_HEIGHT,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.xs,
    backgroundColor: cabinet.surface,
  },
  spaced: {
    marginBottom: TASK_ROW_GAP,
  },
  spacedOverview: {
    marginBottom: OVERVIEW_ROW_GAP,
  },
  overview: {
    gap: spacing.ml,
    paddingHorizontal: spacing.xl,
    borderBottomWidth: 0,
  },
  starter: {
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: STARTER_PADDING_V,
    boxShadow: cabinet.liftShadow,
  },
  metaOverview: {
    gap: spacing.ml,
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
    gap: spacing.ml,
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
});
