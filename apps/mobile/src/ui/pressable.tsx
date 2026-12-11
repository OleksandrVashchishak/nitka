// Pressable з відгуком на натискання (DESIGN-SYSTEM.md, розділ 4: hover вебу → press-стан).
// Той самий API, що в react-native, плюс `feedback`:
// - "opacity" (типово) — затемнення: іконки-кнопки, посилання, таби, поля-тригери;
// - "overlay" — темніший фон: рядки списків і шторок на всю ширину;
// - "scale" — scale.press + затемнення: картки й плитки (з Reduce Motion — тільки затемнення);
// - "none" — відгук малює сам виклик (через `style` чи `children` з `pressed`).
// Відгук анімований на UI-потоці: під пальцем — швидко (duration.pressIn), відпускання —
// м'якою пружиною spring.press, тож картки й рядки не стрибають між станами.
import { useState } from "react";
import {
  Pressable as RNPressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps as RNPressableProps,
  type PressableStateCallbackType,
} from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

import { cabinet } from "@/theme";
import { duration, easing, keepFade, opacity, scale, spring } from "@/theme/motion";

export type PressFeedback = "opacity" | "overlay" | "scale" | "none";

export type PressableProps = RNPressableProps & { feedback?: PressFeedback };

const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

const pressIn = { duration: duration.pressIn, easing: easing.standard, ...keepFade };
const pressOut = { ...spring.press, ...keepFade };

export function Pressable({ feedback = "opacity", ...props }: PressableProps) {
  if (feedback === "none") return <RNPressable {...props} />;
  return <AnimatedFeedbackPressable feedback={feedback} {...props} />;
}

type AnimatedFeedbackProps = RNPressableProps & { feedback: Exclude<PressFeedback, "none"> };

function AnimatedFeedbackPressable({ feedback, style, children, onPressIn, onPressOut, ...rest }: AnimatedFeedbackProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  // Стан `pressed` потрібен лише викликам, що малюють його самі (style чи children — функції):
  // інакше не перерендерюємо вміст на кожен дотик.
  const tracksState = typeof style === "function" || typeof children === "function";
  const [pressed, setPressed] = useState(false);
  const state: PressableStateCallbackType = { pressed, hovered: false };

  const scales = feedback === "scale" && !reduceMotion;
  const dimTo = feedback === "opacity" ? opacity.press : opacity.card;

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (feedback === "overlay") return {};
    return {
      opacity: 1 - (1 - dimTo) * p,
      transform: [{ scale: scales ? 1 - (1 - scale.press) * p : 1 }],
    };
  });
  const overlayStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  const resolvedStyle = typeof style === "function" ? style(state) : style;
  const content = typeof children === "function" ? children(state) : children;
  const radius = feedback === "overlay" ? StyleSheet.flatten(resolvedStyle)?.borderRadius : undefined;

  const handlePressIn = (event: GestureResponderEvent) => {
    progress.set(withTiming(1, pressIn));
    if (tracksState) setPressed(true);
    onPressIn?.(event);
  };
  const handlePressOut = (event: GestureResponderEvent) => {
    progress.set(withSpring(0, pressOut));
    if (tracksState) setPressed(false);
    onPressOut?.(event);
  };

  return (
    <AnimatedPressable {...rest} style={[resolvedStyle, animatedStyle]} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      {feedback === "overlay" ? (
        <Animated.View pointerEvents="none" style={[styles.overlay, { borderRadius: radius }, overlayStyle]} />
      ) : null}
      {content}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: cabinet.pressOverlay },
});

