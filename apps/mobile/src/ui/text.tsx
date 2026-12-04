import { Text as RNText, StyleSheet, type TextProps as RNTextProps } from "react-native";

import { cabinet, maxFontScaleOf, typography, type TypographyVariant } from "@/theme";

export type TextProps = RNTextProps & {
  variant?: TypographyVariant;
  color?: string;
};

/**
 * Єдиний вхід для тексту в апці (DEV-RULES §5): варіант типографіки + колір з токенів.
 * Межа великого системного шрифту — з варіанта (`maxFontScaleOf`), її можна перебити пропом.
 */
export function Text({ variant = "body", color = cabinet.text, style, ...rest }: TextProps) {
  return (
    <RNText maxFontSizeMultiplier={maxFontScaleOf(variant)} {...rest} style={[styles[variant], { color }, style]} />
  );
}

const styles = StyleSheet.create(typography);
