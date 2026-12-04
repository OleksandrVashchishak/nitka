// Частини візарда розумного планування (smart-planning-wizard.tsx, .smart-plan-* ≤767px):
// степер, пункт вибору, блок кроку 2 з шевроном, картка категорії кроку 3.
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

import { PlanChevronIcon, PlanStepDoneIcon, PlanTrashIcon } from "@/icons/smart-plan-icons";
import { haptics } from "@/lib/haptics";
import type { PlanTask } from "@/lib/smart-planning";
import { brand, cabinet, radii, spacing } from "@/theme";
import { duration, easing } from "@/theme/motion";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { PlanCheckMark } from "./plan-check-mark";
import { formatDue } from "./smart-plan";

// ───────── Степер (.smart-plan-stepper)

const STEP_WIDTH = 113; // .smart-plan-step: min-width
const STEP_DOT = 24;
const STEP_LINE_WIDTH = 40;
const STEP_LINE_TOP = 22; // top: 22px
const STEP_LINE_GAP = 36; // right: calc(50% + 36px)
const STEP_LINE_HEIGHT = 2;

export function PlanStepper({ step }: { step: 1 | 2 | 3 }) {
  return (
    <View style={styles.stepper} accessibilityLabel="Кроки планування">
      {([1, 2, 3] as const).map((n, index) => {
        const done = n < step;
        const active = n === step;
        return (
          <View key={n} style={styles.step} accessibilityState={{ selected: active }}>
            {index > 0 ? <View style={[styles.stepLine, (done || active) && styles.stepLineOn]} /> : null}
            <View style={[styles.stepDot, active && styles.stepDotActive, done && styles.stepDotDone]}>
              {done ? (
                <PlanStepDoneIcon />
              ) : (
                <Text variant="step" color={active ? cabinet.text : cabinet.textFaint}>
                  {String(n)}
                </Text>
              )}
            </View>
            <Text variant={done || active ? "step" : "planStep"} color={done || active ? cabinet.text : cabinet.planStepLabel}>
              {`Крок ${n}`}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Біла картка (.smart-plan-card на мобілці). */
export function PlanCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

// ───────── Пункт вибору (.smart-plan-option): уся строка — чекбокс

type PlanOptionProps = {
  label: string;
  checked: boolean;
  onToggle: () => void;
  testID?: string;
};

export function PlanOption({ label, checked, onToggle, testID }: PlanOptionProps) {
  return (
    <Pressable feedback="none"
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
      onPress={() => {
        haptics.selection();
        onToggle();
      }}
    >
      <PlanCheckMark checked={checked} />
      <Text variant="planOption" color={checked ? cabinet.text : cabinet.planOption} style={styles.flex}>
        {label}
      </Text>
    </Pressable>
  );
}

// ───────── Блок кроку 2 (.smart-plan-group)

type PlanBlockProps = {
  id: string;
  title: string;
  allOn: boolean;
  someOn: boolean;
  open: boolean;
  onToggleAll: () => void;
  onToggleOpen: () => void;
  children: ReactNode;
};

export function PlanBlock({ id, title, allOn, someOn, open, onToggleAll, onToggleOpen, children }: PlanBlockProps) {
  const reduceMotion = useReducedMotion();
  const rotation = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    rotation.set(withTiming(open ? 1 : 0, { duration: reduceMotion ? 0 : duration.base, easing: easing.standard }));
  }, [open, reduceMotion, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get() * 180}deg` }] }));

  return (
    <View style={styles.card}>
      <View style={styles.blockRow}>
        <Pressable feedback="none"
          testID={`smart-block-${id}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: someOn ? "mixed" : allOn }}
          style={({ pressed }) => [styles.blockHead, pressed && styles.pressed]}
          onPress={() => {
            haptics.selection();
            onToggleAll();
          }}
        >
          <PlanCheckMark checked={allOn} indeterminate={someOn} />
          <Text variant="planGroup" style={styles.flex}>
            {title}
          </Text>
        </Pressable>
        <Pressable
          testID={`smart-chevron-${id}`}
          accessibilityRole="button"
          accessibilityLabel={open ? "Згорнути" : "Розгорнути"}
          accessibilityState={{ expanded: open }}
          hitSlop={spacing.md}
          style={styles.chevron}
          onPress={onToggleOpen}
        >
          <Animated.View style={chevronStyle}>
            <PlanChevronIcon />
          </Animated.View>
        </Pressable>
      </View>
      {open ? children : null}
    </View>
  );
}

// ───────── Картка категорії кроку 3 (.smart-plan-card у .smart-plan-result-grid)

type PlanResultCardProps = {
  title: string;
  items: PlanTask[];
  onRemove: (task: PlanTask) => void;
};

export function PlanResultCard({ title, items, onRemove }: PlanResultCardProps) {
  return (
    <View style={styles.card}>
      <Text variant="subheading" accessibilityRole="header" style={styles.catTitle}>
        {title}
      </Text>
      {items.map((task, index) => (
        <View key={task.id} testID={`smart-task-${task.id}`} style={[styles.resultRow, index < items.length - 1 && styles.resultRowDivider]}>
          <View style={styles.resultText}>
            <Text variant="bodyMedium">{task.labels.step3}</Text>
            {task.dueDate || task.isUrgent ? (
              <View style={styles.meta}>
                {task.dueDate ? (
                  <Text variant="caption" color={cabinet.textFaint}>
                    {`до ${formatDue(task.dueDate)}`}
                  </Text>
                ) : null}
                {task.isUrgent ? (
                  <View style={styles.urgent}>
                    <Text variant="segmentS" color={cabinet.planUrgentText}>
                      Терміново
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
          <Pressable feedback="none"
            testID={`smart-trash-${task.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Видалити «${task.labels.step3}»`}
            hitSlop={spacing.md}
            style={({ pressed }) => [styles.trash, pressed && styles.pressed]}
            onPress={() => onRemove(task)}
          >
            <PlanTrashIcon />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const ICON_BUTTON = 28; // .smart-plan-trash
const CHEVRON = 32; // .smart-plan-chevron
const RESULT_ROW_MIN = 48;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { backgroundColor: cabinet.pressOverlay },
  stepper: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: spacing.x3,
  },
  step: {
    width: STEP_WIDTH,
    alignItems: "center",
    gap: spacing.ml,
  },
  stepLine: {
    position: "absolute",
    top: STEP_LINE_TOP,
    left: STEP_WIDTH / 2 - STEP_LINE_GAP - STEP_LINE_WIDTH,
    width: STEP_LINE_WIDTH,
    height: STEP_LINE_HEIGHT,
    borderRadius: STEP_LINE_HEIGHT / 2,
    backgroundColor: cabinet.planStepLine,
  },
  stepLineOn: { backgroundColor: cabinet.text },
  stepDot: {
    width: STEP_DOT,
    height: STEP_DOT,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.planStepIdle,
  },
  stepDotActive: { backgroundColor: brand.lime },
  stepDotDone: { backgroundColor: cabinet.text },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lx,
    paddingVertical: spacing.lx,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.xl,
  },
  card: {
    backgroundColor: cabinet.surface,
    borderRadius: radii.x3,
    boxShadow: cabinet.planCardShadow,
    paddingTop: spacing.xs,
    paddingRight: spacing.xs,
    paddingBottom: spacing.xs,
    paddingLeft: spacing.md,
  },
  blockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  blockHead: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: spacing.ml,
    paddingHorizontal: spacing.md,
    borderRadius: radii.xl,
  },
  chevron: {
    width: CHEVRON,
    height: CHEVRON,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
  },
  catTitle: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xs,
  },
  resultRow: {
    minHeight: RESULT_ROW_MIN,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: cabinet.planDivider,
  },
  resultRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: cabinet.taskRowBorder,
  },
  resultText: {
    flex: 1,
    gap: spacing.xs,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  urgent: {
    paddingVertical: spacing.xxs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: cabinet.planUrgent,
  },
  trash: {
    width: ICON_BUTTON,
    height: ICON_BUTTON,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
  },
});
