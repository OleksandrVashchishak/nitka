// Порт apps/web/src/components/ui/checkbox.tsx (+ styles/ui/_checkbox.scss): заокруглений
// квадрат, обраний — лаймовий з галочкою. З `label` уся строка — одна зона дотику
// (у вебі <label> навколо чекбокса).
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { haptics } from "@/lib/haptics";
import { brand, cabinet, spacing } from "@/theme";
import { duration, easing, keepFade } from "@/theme/motion";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const BOX = 24;
const BOX_RADIUS = BOX / 2; // коло
const BOX_BORDER = 1.5;
const MARK = 12;
const MARK_HIDDEN_SCALE = 0.55;
const MARK_DELAY = 60; // transition-delay: 0.06s
const HIT_SLOP = 10; // 24 + 2×10 = 44 (DEV-RULES §9)

export type CheckboxProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  /** Підпис для скрінрідера без видимого тексту (чекбокс у рядку задачі) */
  accessibilityLabel?: string;
  disabled?: boolean;
  testID?: string;
};

function Mark({ checked }: { checked: boolean }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(checked ? 1 : 0);

  useEffect(() => {
    progress.set(
      checked ? withDelay(MARK_DELAY, withTiming(1, { duration: duration.base, easing: easing.enter, ...keepFade })) : withTiming(0, { duration: duration.fast, ...keepFade }),
    );
  }, [checked, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: reduceMotion ? 1 : MARK_HIDDEN_SCALE + (1 - MARK_HIDDEN_SCALE) * progress.get() }],
  }));

  return (
    <View style={[styles.box, checked && styles.boxChecked]}>
      <Animated.View style={style}>
        <Svg width={MARK} height={MARK} viewBox="0 0 12 12" fill="none">
          <Path d="M2.4 6.2 4.9 8.7 9.6 3.4" stroke={cabinet.text} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function Checkbox({ checked, onCheckedChange, label, accessibilityLabel, disabled, testID }: CheckboxProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityLabel={label ?? accessibilityLabel}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      hitSlop={HIT_SLOP}
      style={[styles.row, disabled && styles.disabled]}
      onPress={() => {
        haptics.selection();
        onCheckedChange(!checked);
      }}
    >
      <Mark checked={checked} />
      {label ? <Text variant="caption">{label}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.ml,
  },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: BOX_RADIUS,
    borderWidth: BOX_BORDER,
    borderColor: cabinet.chipBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    borderColor: brand.lime,
    backgroundColor: brand.lime,
  },
  disabled: {
    opacity: 0.5,
  },
});
