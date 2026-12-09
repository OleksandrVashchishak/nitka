// Єдиний степер кроків для всієї апки (розумне планування, онбординг, розсадка, конструктор сайту):
// кружечок із цифрою, праворуч слово, між кроками лінія на всю вільну ширину.
// Пройдений крок — чорний кружечок із галочкою, поточний — лаймовий, наступні — сірі.
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { PlanStepDoneIcon } from "@/icons/smart-plan-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

const DOT = 22;
const LINE_HEIGHT = 2;
const LINE_MIN = 8;

export type StepperItem = { id: string; label: string; testID?: string };

type StepperProps = {
  steps: readonly StepperItem[];
  /** id поточного кроку */
  active: string;
  accessibilityLabel?: string;
  /** Якщо задано — кроки натискні (конструктор сайту). */
  onSelect?: (id: string) => void;
};

export function Stepper({ steps, active, accessibilityLabel, onSelect }: StepperProps) {
  const activeIndex = steps.findIndex((item) => item.id === active);
  return (
    <View style={styles.stepper} accessibilityLabel={accessibilityLabel}>
      {steps.map((item, index) => {
        const done = index < activeIndex;
        const current = index === activeIndex;
        const content = (
          <>
            <View style={[styles.dot, current && styles.dotActive, done && styles.dotDone]}>
              {done ? (
                <PlanStepDoneIcon />
              ) : (
                <Text variant="step" color={current ? cabinet.text : cabinet.textFaint}>
                  {String(index + 1)}
                </Text>
              )}
            </View>
            <Text
              variant={current ? "step" : "planStep"}
              color={current || done ? cabinet.text : cabinet.planStepLabel}
              numberOfLines={1}
              style={styles.label}
            >
              {item.label}
            </Text>
          </>
        );
        return (
          <Fragment key={item.id}>
            {index > 0 ? <View style={[styles.line, index <= activeIndex && styles.lineOn]} /> : null}
            {onSelect ? (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: current }}
                testID={item.testID}
                hitSlop={spacing.lg}
                style={[styles.step, current && styles.stepCurrent]}
                onPress={() => onSelect(item.id)}
              >
                {content}
              </Pressable>
            ) : (
              <View style={[styles.step, current && styles.stepCurrent]} accessibilityState={{ selected: current }}>
                {content}
              </View>
            )}
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", gap: spacing.xs },
  step: { flexDirection: "row", alignItems: "center", gap: spacing.xs, flexShrink: 1 },
  stepCurrent: { flexShrink: 0 },
  label: { flexShrink: 1 },
  line: {
    flex: 1,
    minWidth: LINE_MIN,
    height: LINE_HEIGHT,
    borderRadius: LINE_HEIGHT / 2,
    backgroundColor: cabinet.planStepLine,
  },
  lineOn: { backgroundColor: cabinet.text },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.planStepIdle,
  },
  dotActive: { backgroundColor: brand.lime },
  dotDone: { backgroundColor: cabinet.text },
});
