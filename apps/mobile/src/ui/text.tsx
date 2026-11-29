import { Text as RNText, StyleSheet, type TextProps as RNTextProps } from "react-native";

import { cabinet, typography, type TypographyVariant } from "@/theme";

export type TextProps = RNTextProps & {
  variant?: TypographyVariant;
  color?: string;
};

/** Єдиний вхід для тексту в апці (DEV-RULES §5): варіант типографіки + колір з токенів. */
export function Text({ variant = "body", color = cabinet.text, style, ...rest }: TextProps) {
  return <RNText {...rest} style={[styles[variant], { color }, style]} />;
}

const styles = StyleSheet.create(typography);
