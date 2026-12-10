// Порт apps/web/src/components/ui/radio.tsx (+ styles/ui/_radio.scss): RadioGroup і
// RadioOption — капсула з позначкою; обрана — лаймова, позначка — винний диск з лаймовою точкою.
import { useEffect, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { duration, easing, keepFade } from "@/theme/motion";
import { Text } from "@/ui/text";

const MARK = 20;
const DOT = 8;
const MARK_BORDER = 1.5;
const OPTION_MIN_HEIGHT = 52;
const DOT_HIDDEN_SCALE = 0.35;
const DOT_DELAY = 40; // transition-delay: 0.04s
const OPTION_PRESS_SCALE = 0.985; // .fata-radio-option:active (масштаб позначки 0.9 під пальцем не видно — не переносимо)
const LABEL_LINE_HEIGHT = 17; // .fata-radio-option: line-height 1 — двохрядкові підписи щільні

export function Radio({ checked }: { checked: boolean }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(checked ? 1 : 0);

  useEffect(() => {
    progress.set(checked ? withDelay(DOT_DELAY, withTiming(1, { duration: duration.slow, easing: easing.enter, ...keepFade })) : withTiming(0, { duration: duration.fast, ...keepFade }));
  }, [checked, progress]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: reduceMotion ? 1 : DOT_HIDDEN_SCALE + (1 - DOT_HIDDEN_SCALE) * progress.get() }],
  }));

  return (
    <View style={[styles.mark, checked && styles.markChecked]}>
      <Animated.View style={[styles.dot, dotStyle]} />
    </View>
  );
}

export function RadioGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {children}
    </View>
  );
}

export type RadioOptionProps = {
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  children: string;
  /** Другий рядок дрібніше (Налаштування › Сповіщення: частота нагадувань) */
  description?: string;
  testID?: string;
};

export function RadioOption({ selected, onSelect, disabled, children, description, testID }: RadioOptionProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressed.get() }] }));

  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPressIn={() => {
        if (!reduceMotion) pressed.set(withTiming(OPTION_PRESS_SCALE, { duration: duration.fast, easing: easing.standard }));
      }}
      onPressOut={() => pressed.set(withTiming(1, { duration: duration.fast, easing: easing.standard }))}
      onPress={() => {
        if (!selected) haptics.selection();
        onSelect();
      }}
    >
      <Animated.View
        style={[
          styles.option,
          description ? styles.optionTall : null,
          selected && styles.optionSelected,
          disabled && styles.disabled,
          pressStyle,
        ]}
      >
        <Radio checked={selected} />
        {description ? (
          <View style={styles.texts}>
            <Text variant="bodyMedium" color={cabinet.textStrong}>
              {children}
            </Text>
            <Text variant="caption" color={cabinet.textSubtle}>
              {description}
            </Text>
          </View>
        ) : (
          <Text variant="bodyMedium" color={cabinet.textStrong} style={styles.label}>
            {children}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: MARK,
    height: MARK,
    borderRadius: radii.pill,
    borderWidth: MARK_BORDER,
    borderColor: cabinet.line,
    backgroundColor: cabinet.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  markChecked: {
    borderColor: brand.wine,
    backgroundColor: brand.wine,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: radii.pill,
    backgroundColor: brand.lime,
  },
  group: {
    gap: spacing.xl,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
    minHeight: OPTION_MIN_HEIGHT,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: cabinet.line,
    borderRadius: radii.x4,
    backgroundColor: cabinet.surface,
  },
  optionTall: {
    alignItems: "flex-start",
  },
  texts: {
    flex: 1,
    gap: spacing.xxs,
  },
  optionSelected: {
    backgroundColor: brand.lime,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    flex: 1,
    lineHeight: LABEL_LINE_HEIGHT,
  },
});
