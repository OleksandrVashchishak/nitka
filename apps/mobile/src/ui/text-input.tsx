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
import { FIELD_HEIGHT, fieldStyles, useFieldBase } from "@/ui/field-style";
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
  /** Помилка: червона рамка, а hint показуємо червоним */
  invalid?: boolean;
};

const SIZES: Record<TextInputSize, { height: number; paddingHorizontal: number; fontSize: number; fontFamily: string }> = {
  xs: { height: 26, paddingHorizontal: spacing.lg, fontSize: 12, fontFamily: families.sansMedium },
  s: { height: 33, paddingHorizontal: spacing.lg, fontSize: 14, fontFamily: families.sansMedium },
  m: { height: 41, paddingHorizontal: spacing.xl, fontSize: 14, fontFamily: families.sansRegular },
  l: { height: FIELD_HEIGHT, paddingHorizontal: spacing.xl, fontSize: 14, fontFamily: families.sansRegular },
  xl: { height: 56, paddingHorizontal: spacing.xxl, fontSize: 15, fontFamily: families.sansRegular },
};

/** Місце під endAdornment (.fata-text-input__control--with-end: padding-right 44px) */
const END_SLOT = 44;
/** Місце під startAdornment (pl-11 = 44px) */
const START_SLOT = 44;

export const TextInput = forwardRef<TextInputInstance, TextInputProps>(function TextInput(
  { label, size = "l", shape = "rect", endAdornment, startAdornment, hint, invalid, onFocus, onBlur, editable = true, ...rest },
  ref,
) {
  const fieldBase = useFieldBase();
  const [focused, setFocused] = useState(false);
  const sizeStyle = SIZES[size];
  // Прямокутні поля — м'яка заливка (field-style); пілюлі екранів входу лишаються з рамкою.
  const soft = shape === "rect";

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
            soft ? fieldBase : styles.control,
            styles.text,
            {
              height: sizeStyle.height,
              paddingHorizontal: sizeStyle.paddingHorizontal,
              fontSize: sizeStyle.fontSize,
              fontFamily: sizeStyle.fontFamily,
              ...(soft ? null : { borderRadius: radii.x4 }),
            },
            endAdornment ? styles.withEnd : null,
            startAdornment ? styles.withStart : null,
            focused && (soft ? fieldStyles.focused : styles.focused),
            invalid && fieldStyles.invalid,
            !editable && (soft ? [fieldStyles.disabled, styles.textDisabled] : styles.disabled),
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
        <Text variant="small" color={invalid ? cabinet.error : cabinet.hint}>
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
  },
  text: {
    color: cabinet.text,
  },
  textDisabled: {
    color: cabinet.fieldTextDisabled,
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
