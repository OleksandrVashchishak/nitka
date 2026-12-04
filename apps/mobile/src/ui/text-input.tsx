// Порт apps/web/src/components/ui/text-input.tsx (+ styles/ui/_text-input.scss):
// label / size / shape / endAdornment / hint. Решта props — як у RN TextInput
// (keyboardType, autoComplete, textContentType… — DEV-RULES §9).
import { forwardRef, useState, type ReactNode } from "react";
import {
  TextInput as RNTextInput,
  StyleSheet,
  View,
  type TextInputInstance,
  type TextInputProps as RNTextInputProps,
} from "react-native";

import { cabinet, families, fontScale, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

export type TextInputSize = "xs" | "s" | "m" | "l" | "xl";
export type TextInputShape = "rect" | "pill";

export type TextInputProps = Omit<RNTextInputProps, "style"> & {
  label?: string;
  size?: TextInputSize;
  shape?: TextInputShape;
  endAdornment?: ReactNode;
  /** Іконка зліва (напр. пошук у полі міста онбордингу, pl-11 у вебі) */
  startAdornment?: ReactNode;
  hint?: string;
};

const SIZES: Record<TextInputSize, { height: number; paddingHorizontal: number; fontSize: number; fontFamily: string }> = {
  xs: { height: 26, paddingHorizontal: spacing.lg, fontSize: 12, fontFamily: families.sansMedium },
  s: { height: 33, paddingHorizontal: spacing.lg, fontSize: 14, fontFamily: families.sansMedium },
  m: { height: 41, paddingHorizontal: spacing.xl, fontSize: 14, fontFamily: families.sansRegular },
  l: { height: 47, paddingHorizontal: spacing.xl, fontSize: 14, fontFamily: families.sansRegular },
  xl: { height: 56, paddingHorizontal: spacing.xxl, fontSize: 15, fontFamily: families.sansRegular },
};

/** Місце під endAdornment (.fata-text-input__control--with-end: padding-right 44px) */
const END_SLOT = 44;
/** Місце під startAdornment (pl-11 = 44px) */
const START_SLOT = 44;

export const TextInput = forwardRef<TextInputInstance, TextInputProps>(function TextInput(
  { label, size = "l", shape = "rect", endAdornment, startAdornment, hint, onFocus, onBlur, editable = true, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const sizeStyle = SIZES[size];

  return (
    <View style={styles.root}>
      {label ? <Text variant="label">{label}</Text> : null}
      <View>
        <RNTextInput
          maxFontSizeMultiplier={fontScale.input}
          ref={ref}
          {...rest}
          editable={editable}
          placeholderTextColor={cabinet.textSubtle}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.control,
            {
              height: sizeStyle.height,
              paddingHorizontal: sizeStyle.paddingHorizontal,
              fontSize: sizeStyle.fontSize,
              fontFamily: sizeStyle.fontFamily,
              borderRadius: shape === "pill" ? radii.x4 : radii.xs,
            },
            endAdornment ? styles.withEnd : null,
            startAdornment ? styles.withStart : null,
            focused && styles.focused,
            !editable && styles.disabled,
          ]}
        />
        {startAdornment ? (
          <View style={styles.start} pointerEvents="none">
            {startAdornment}
          </View>
        ) : null}
        {endAdornment ? <View style={styles.end}>{endAdornment}</View> : null}
      </View>
      {hint ? (
        <Text variant="small" color={cabinet.hint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    gap: spacing.sm,
  },
  control: {
    borderWidth: 1,
    borderColor: cabinet.line,
    backgroundColor: cabinet.surface,
    color: cabinet.text,
  },
  withEnd: {
    paddingRight: END_SLOT,
  },
  withStart: {
    paddingLeft: START_SLOT,
  },
  start: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: spacing.xl,
    justifyContent: "center",
  },
  focused: {
    borderColor: cabinet.text,
  },
  disabled: {
    opacity: 0.6,
  },
  end: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: spacing.xl,
    justifyContent: "center",
  },
});
