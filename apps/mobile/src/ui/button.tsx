// Порт apps/web/src/components/ui/button.tsx (+ styles/ui/_button.scss): ті самі
// size / tone / fullWidth / loading / loadingText. Замість hover і «хвилі» —
// press-стан: scale.press + темніший фон (DESIGN-SYSTEM.md, розділ 4).
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type PressableProps } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";

import { brand, cabinet, radii, spacing, type TypographyVariant } from "@/theme";
import { scale, spring } from "@/theme/motion";
import { Text } from "@/ui/text";

/**
 * Правила висоти (docs/mobileApp/DESIGN-SYSTEM.md, «Висота кнопок»):
 * - `m` (46) — головна дія в картці, банері, порожньому стані («Додати гостей», «Запросити», «Розпочати розумне планування»);
 * - `l` (56) — дія екрана чи шторки: збереження форми, «Скасувати» внизу, закріплений футер;
 * - `s` (36) — другорядна дія всередині рядка чи поля (завантажити фото, «Додати» біля списку);
 * - `xl` (56, ширші відступи) — лише завершення онбордингу.
 * Не підбирайте висоту «на око» під конкретне місце — оберіть за роллю.
 */
export type ButtonSize = "s" | "m" | "l" | "xl";
export type ButtonTone = "light" | "dark" | "brand" | "outline" | "ghost" | "black" | "ink" | "accent" | "blaze" | "soft";

export type ButtonProps = Omit<PressableProps, "children" | "style"> & {
  size?: ButtonSize;
  tone?: ButtonTone;
  fullWidth?: boolean;
  loading?: boolean;
  loadingText?: string;
  /** Іконка перед текстом (напр. логотип Google) */
  icon?: ReactNode;
  children: string;
};

/** Висота кнопки фіксована, тож напис завжди в один рядок: довгий (чи великий системний шрифт) трохи стискається. */
const FIT_MIN_SCALE = 0.8;
/**
 * Android: adjustsFontSizeToFit ламає напис, що й так влазить, — переносить решту слів у прихований
 * другий рядок («Змінити пароль» → «Змінити», QA-BUGS №5). Тому там стискаємо лише напис, який
 * справді обрізався («…» в onTextLayout): для такого стискання Android працює правильно.
 */
const FIT_ALWAYS = Platform.OS === "ios";

const SIZES: Record<ButtonSize, { height: number; paddingHorizontal: number; text: TypographyVariant }> = {
  s: { height: 36, paddingHorizontal: spacing.xl, text: "buttonS" },
  m: { height: 46, paddingHorizontal: spacing.x3, text: "buttonM" },
  l: { height: 56, paddingHorizontal: spacing.x5, text: "buttonL" },
  xl: { height: 56, paddingHorizontal: spacing.x6, text: "buttonL" },
};

type ToneStyle = { background: string; pressed: string; color: string; border?: string };

const TONES: Record<ButtonTone, ToneStyle> = {
  light: { background: brand.lime, pressed: cabinet.limePressed, color: brand.wine },
  dark: { background: brand.wine, pressed: cabinet.winePressed, color: cabinet.surface },
  brand: { background: brand.wine, pressed: cabinet.winePressed, color: brand.lime, border: brand.lime },
  outline: { background: cabinet.surface, pressed: cabinet.surfaceMuted, color: cabinet.textStrong, border: cabinet.line },
  ghost: { background: "transparent", pressed: cabinet.pressOverlay, color: cabinet.text, border: cabinet.black },
  black: { background: cabinet.black, pressed: cabinet.blackPressed, color: cabinet.surface },
  ink: { background: brand.ink, pressed: cabinet.inkPressed, color: brand.lime },
  accent: { background: brand.blaze, pressed: cabinet.accentPressed, color: brand.ink },
  blaze: { background: brand.blaze, pressed: cabinet.accentPressed, color: cabinet.surface },
  // Другорядна дія в білій картці: заливка як у полів форм, без рамки (Google на вході)
  soft: { background: cabinet.fieldFill, pressed: cabinet.lineNeutral, color: cabinet.textStrong },
};

export function Button({
  size = "l",
  tone = "dark",
  fullWidth,
  loading = false,
  loadingText,
  icon,
  disabled,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const sizeStyle = SIZES[size];
  const toneStyle = TONES[tone];
  const pressScale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressScale.get() }] }));
  const inactive = disabled || loading;
  const label = loading && loadingText ? loadingText : children;
  const [overflow, setOverflow] = useState<ReactNode>(null);
  const fit = FIT_ALWAYS || overflow === label;

  return (
    <Animated.View style={[fullWidth && styles.full, animatedStyle]}>
      <Pressable
        {...rest}
        accessibilityRole="button"
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPressIn={(event) => {
          if (!reduceMotion) pressScale.set(withSpring(scale.press, spring.press));
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          pressScale.set(withSpring(1, spring.press));
          onPressOut?.(event);
        }}
        style={({ pressed }) => [
          styles.base,
          { height: sizeStyle.height, paddingHorizontal: sizeStyle.paddingHorizontal },
          {
            backgroundColor: pressed ? toneStyle.pressed : toneStyle.background,
            borderColor: toneStyle.border ?? "transparent",
          },
          disabled && !loading && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={toneStyle.color} />
        ) : icon ? (
          <View style={styles.icon}>{icon}</View>
        ) : null}
        <Text
          variant={sizeStyle.text}
          color={toneStyle.color}
          numberOfLines={1}
          adjustsFontSizeToFit={fit}
          minimumFontScale={FIT_MIN_SCALE}
          style={styles.label}
          onTextLayout={
            fit
              ? undefined
              : (event) => {
                  const lines = event.nativeEvent.lines;
                  if (lines.length > 1 || (typeof label === "string" && !lines[0]?.text.startsWith(label))) setOverflow(label);
                }
          }
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  full: {
    alignSelf: "stretch",
  },
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  icon: {
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    flexShrink: 1,
  },
});
