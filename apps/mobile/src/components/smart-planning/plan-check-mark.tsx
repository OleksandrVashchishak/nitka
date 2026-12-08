// Квадрат чекбокса для рядків розумного планування, де кнопкою є весь рядок
// (.smart-plan-option + <Checkbox> у вебі). Вигляд — як src/ui/checkbox.tsx, плюс
// частковий вибір (риска, `indeterminate` веб-Checkbox) для блоку кроку 2.
// Спільний Checkbox не чіпаємо без погодження з другою машиною (MAC-HANDOFF.md, розділ 5),
// тому позначка поки живе тут (PLAN.md, «Відкриті питання»).
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { brand, cabinet } from "@/theme";
import { duration, easing, keepFade } from "@/theme/motion";

const BOX = 24;
const BOX_RADIUS = BOX / 2; // коло
const BOX_BORDER = 1.5;
const MARK = 12;
const MARK_HIDDEN_SCALE = 0.55;
const MARK_DELAY = 60; // transition-delay: 0.06s

type PlanCheckMarkProps = {
  checked: boolean;
  indeterminate?: boolean;
};

export function PlanCheckMark({ checked, indeterminate = false }: PlanCheckMarkProps) {
  const reduceMotion = useReducedMotion();
  const on = checked || indeterminate;
  const progress = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    progress.set(
      on
        ? withDelay(MARK_DELAY, withTiming(1, { duration: duration.base, easing: easing.enter, ...keepFade }))
        : withTiming(0, { duration: duration.fast, ...keepFade }),
    );
  }, [on, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: reduceMotion ? 1 : MARK_HIDDEN_SCALE + (1 - MARK_HIDDEN_SCALE) * progress.get() }],
  }));

  return (
    <View style={[styles.box, on && styles.boxOn]}>
      <Animated.View style={style}>
        <Svg width={MARK} height={MARK} viewBox="0 0 12 12" fill="none">
          {indeterminate && !checked ? (
            <Path d="M2.5 6h7" stroke={cabinet.text} strokeWidth={1.7} strokeLinecap="round" />
          ) : (
            <Path d="M2.4 6.2 4.9 8.7 9.6 3.4" stroke={cabinet.text} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: BOX,
    height: BOX,
    borderRadius: BOX_RADIUS,
    borderWidth: BOX_BORDER,
    borderColor: cabinet.chipBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  boxOn: {
    borderColor: brand.lime,
    backgroundColor: brand.lime,
  },
});
