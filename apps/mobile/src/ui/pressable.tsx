// Pressable з відгуком на натискання (DESIGN-SYSTEM.md, розділ 4: hover вебу → press-стан).
// Той самий API, що в react-native, плюс `feedback`:
// - "opacity" (типово) — затемнення: іконки-кнопки, посилання, таби, поля-тригери;
// - "overlay" — темніший фон: рядки списків і шторок на всю ширину;
// - "scale" — scale.press + затемнення: картки й плитки (з Reduce Motion — тільки затемнення);
// - "none" — відгук малює сам виклик (через `style` чи `children` з `pressed`).
import { Pressable as RNPressable, StyleSheet, type PressableProps as RNPressableProps } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { cabinet } from "@/theme";
import { opacity, scale } from "@/theme/motion";

export type PressFeedback = "opacity" | "overlay" | "scale" | "none";

export type PressableProps = RNPressableProps & { feedback?: PressFeedback };

export function Pressable({ feedback = "opacity", style, ...rest }: PressableProps) {
  const reduceMotion = useReducedMotion();
  if (feedback === "none") return <RNPressable style={style} {...rest} />;
  const pressedStyle = styles[feedback === "scale" && reduceMotion ? "dim" : feedback];
  return (
    <RNPressable
      style={(state) => [typeof style === "function" ? style(state) : style, state.pressed && pressedStyle]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  opacity: { opacity: opacity.press },
  overlay: { backgroundColor: cabinet.pressOverlay },
  scale: { opacity: opacity.card, transform: [{ scale: scale.press }] },
  dim: { opacity: opacity.card }, // "scale" з Reduce Motion
});
