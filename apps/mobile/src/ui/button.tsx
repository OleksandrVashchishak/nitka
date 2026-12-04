// Порт apps/web/src/components/ui/button.tsx (+ styles/ui/_button.scss): ті самі
// size / tone / fullWidth / loading / loadingText. Замість hover і «хвилі» —
// press-стан: scale.press + темніший фон (DESIGN-SYSTEM.md, розділ 4).
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { brand, cabinet, radii, spacing, type TypographyVariant } from "@/theme";
import { duration, easing, scale } from "@/theme/motion";
import { Text } from "@/ui/text";

export type ButtonSize = "s" | "m" | "l" | "xl";
export type ButtonTone = "light" | "dark" | "brand" | "outline" | "ghost" | "black" | "ink" | "accent" | "blaze";

export type ButtonProps = Omit<PressableProps, "children" | "style"> & {
  size?: ButtonSize;
  tone?: ButtonTone;
  fullWidth?: boolean;
  loading?: boolean;
  loadingText?: string;
  /** Іконка перед текстом (напр. логотип Google) */
  icon?: ReactNode;
  /** Довгий напис в один рядок: трохи зменшується, а не переноситься (у вебі на мобілці — менший кегль) */
  fitText?: boolean;
  children: string;
};

const FIT_MIN_SCALE = 0.8;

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
};

export function Button({
  size = "l",
  tone = "dark",
  fullWidth,
  loading = false,
  loadingText,
  icon,
  fitText,
  disabled,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const sizeStyle = SIZES[size];
  const toneStyle = TONES[tone];
  const pressScale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressScale.get() }] }));
  const inactive = disabled || loading;

  return (
    <Animated.View style={[fullWidth && styles.full, animatedStyle]}>
      <Pressable
        {...rest}
        accessibilityRole="button"
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPressIn={(event) => {
          pressScale.set(withTiming(scale.press, { duration: duration.fast, easing: easing.standard }));
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          pressScale.set(withTiming(1, { duration: duration.exit, easing: easing.exit }));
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
          numberOfLines={fitText ? 1 : undefined}
          adjustsFontSizeToFit={fitText}
          minimumFontScale={fitText ? FIT_MIN_SCALE : undefined}
          style={fitText ? styles.fitText : undefined}
        >
          {loading && loadingText ? loadingText : children}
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
  fitText: {
    flexShrink: 1,
  },
});
