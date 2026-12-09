// Єдиний степер кроків для всієї апки: кружечки з лініями між ними, підпис під кружечком.
// Вигляд — за візардом розумного планування (його взято за еталон для онбордингу, розсадки,
// конструктора сайту). Пройдений крок — чорний кружечок із галочкою, поточний — лаймовий.
import { StyleSheet, View } from "react-native";

import { PlanStepDoneIcon } from "@/icons/smart-plan-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

const STEP_WIDTH = 113;
const DOT = 24;
const LINE_WIDTH = 40;
const LINE_TOP = 22;
const LINE_GAP = 36;
const LINE_HEIGHT = 2;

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
        const on = done || current;
        const content = (
          <>
            {index > 0 ? <View style={[styles.line, on && styles.lineOn]} /> : null}
            <View style={[styles.dot, current && styles.dotActive, done && styles.dotDone]}>
              {done ? (
                <PlanStepDoneIcon />
              ) : (
                <Text variant="step" color={current ? cabinet.text : cabinet.textFaint}>
                  {String(index + 1)}
                </Text>
              )}
            </View>
            <Text variant={on ? "step" : "planStep"} color={on ? cabinet.text : cabinet.planStepLabel}>
              {item.label}
            </Text>
          </>
        );
        return onSelect ? (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: current }}
            testID={item.testID}
            hitSlop={spacing.lg}
            style={styles.step}
            onPress={() => onSelect(item.id)}
          >
            {content}
          </Pressable>
        ) : (
          <View key={item.id} style={styles.step} accessibilityState={{ selected: current }}>
            {content}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: "row", justifyContent: "center" },
  step: { width: STEP_WIDTH, alignItems: "center", gap: spacing.ml },
  line: {
    position: "absolute",
    top: LINE_TOP,
    left: STEP_WIDTH / 2 - LINE_GAP - LINE_WIDTH,
    width: LINE_WIDTH,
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
