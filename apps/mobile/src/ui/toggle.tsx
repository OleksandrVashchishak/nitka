// Перемикач (website-editor-toggle.tsx вебу: трек 36×20, кружечок 14, увімкнено — зелений).
// Системний Switch на iOS 26 більший і малювався не по центру рядка — свій має сталий розмір.
// Один на всю апку: сайт-запрошення, налаштування сповіщень.
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { haptics } from "@/lib/haptics";
import { cabinet } from "@/theme";
import { duration, easing } from "@/theme/motion";
import { Pressable } from "@/ui/pressable";

const TRACK_W = 36;
const TRACK_H = 20;
const KNOB = 14;
const KNOB_INSET = (TRACK_H - KNOB) / 2;
const KNOB_TRAVEL = TRACK_W - KNOB - KNOB_INSET * 2;
const HIT_SLOP = 12; // 20 + 2×12 = 44

type ToggleProps = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
};

export function Toggle({ label, value, onChange, disabled, testID }: ToggleProps) {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.set(withTiming(value ? 1 : 0, { duration: duration.fast, easing: easing.standard }));
  }, [value, progress]);

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: KNOB_TRAVEL * progress.get() }] }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      testID={testID}
      hitSlop={HIT_SLOP}
      style={[styles.track, value && styles.trackOn, disabled && styles.disabled]}
      onPress={() => {
        haptics.selection();
        onChange(!value);
      }}
    >
      <Animated.View style={[styles.knob, knobStyle]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: TRACK_W, height: TRACK_H, borderRadius: TRACK_H / 2, backgroundColor: cabinet.planStepIdle },
  trackOn: { backgroundColor: cabinet.editorToggleOn },
  disabled: { opacity: 0.5 },
  knob: {
    position: "absolute",
    top: KNOB_INSET,
    left: KNOB_INSET,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: cabinet.surface,
  },
});
