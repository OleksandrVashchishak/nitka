// Число, що «доїжджає» до нового значення, а не перестрибує: суми бюджету, лічильники.
// На першому показі — одразу кінцеве значення (дані з кешу не «набігають» щоразу);
// анімується лише зміна: додали витрату — сума плавно докручується. Крива й тривалість —
// як у смуги готовності (duration.progress, easing.progress). Моноширинні цифри, щоб текст
// не тремтів. З Reduce Motion — одразу нове значення.
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { useAnimatedReaction, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { duration, easing } from "@/theme/motion";
import { Text, type TextProps } from "@/ui/text";

function useAnimatedNumber(target: number) {
  const reduceMotion = useReducedMotion();
  const value = useSharedValue(target);
  const [shown, setShown] = useState(target);

  useEffect(() => {
    value.set(reduceMotion ? target : withTiming(target, { duration: duration.progress, easing: easing.progress }));
  }, [reduceMotion, target, value]);

  useAnimatedReaction(
    () => Math.round(value.get()),
    (next, prev) => {
      if (next !== prev) scheduleOnRN(setShown, next);
    },
  );

  return shown;
}

type AnimatedNumberProps = Omit<TextProps, "children"> & {
  value: number;
  format?: (value: number) => string;
};

export function AnimatedNumber({ value, format = String, style, ...rest }: AnimatedNumberProps) {
  const shown = useAnimatedNumber(value);
  return (
    <Text {...rest} style={[styles.tabular, style]}>
      {format(shown)}
    </Text>
  );
}

const styles = StyleSheet.create({
  tabular: { fontVariant: ["tabular-nums"] },
});
