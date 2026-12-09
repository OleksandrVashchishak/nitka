// Порт apps/web/src/components/ui/textarea.tsx (+ styles/ui/_textarea.scss), розмір l:
// label / hint, поле на кілька рядків, що росте з текстом від minHeight.
// Решта props — як у RN TextInput (maxLength, placeholder, editable…).
import { forwardRef, useState } from "react";
import {
  TextInput as RNTextInput,
  StyleSheet,
  View,
  type TextInputInstance,
  type TextInputProps as RNTextInputProps,
} from "react-native";

import { cabinet, families, fontScale, spacing } from "@/theme";
import { fieldStyles, useFieldBase } from "@/ui/field-style";
import { Text } from "@/ui/text";

export type TextareaProps = Omit<RNTextInputProps, "style" | "multiline"> & {
  label?: string;
  hint?: string;
  /** Мінімальна висота поля (.fata-textarea__control--l: 118; сторінки перекривають) */
  minHeight?: number;
};

/** .fata-textarea__control--l */
const CONTROL = { minHeight: 118, paddingVertical: 14, fontSize: 14, lineHeight: 20 };

export const Textarea = forwardRef<TextInputInstance, TextareaProps>(function Textarea(
  { label, hint, minHeight = CONTROL.minHeight, onFocus, onBlur, editable = true, ...rest },
  ref,
) {
  const fieldBase = useFieldBase();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.root}>
      {label ? <Text variant="label">{label}</Text> : null}
      <RNTextInput
        maxFontSizeMultiplier={fontScale.input}
        ref={ref}
        {...rest}
        multiline
        textAlignVertical="top"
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
          fieldBase,
          styles.control,
          { minHeight },
          focused && fieldStyles.focused,
          !editable && [fieldStyles.disabled, styles.disabled],
        ]}
      />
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
    color: cabinet.text,
    paddingTop: CONTROL.paddingVertical,
    paddingBottom: CONTROL.paddingVertical,
    fontFamily: families.sansRegular,
    fontSize: CONTROL.fontSize,
    lineHeight: CONTROL.lineHeight,
  },
  disabled: {
    color: cabinet.fieldTextDisabled,
  },
});
