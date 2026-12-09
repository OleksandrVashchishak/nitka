// Спільний вигляд полів форм (текст, дата, дропдаун, багаторядкове): м'яка сіра заливка без
// рамки; у фокусі чи відкритому дропдауні — біле поле з чорною рамкою; помилка — червона рамка.
import { createContext, useContext } from "react";
import { StyleSheet } from "react-native";

import { cabinet, radii, spacing } from "@/theme";

export const FIELD_HEIGHT = 48;
const FIELD_BORDER = 1.5;

/** Поля всередині сірої плашки (inviteBox): сіра заливка зливається з фоном, тож поле біле з тонкою рамкою. */
export const FieldOnGreyContext = createContext(false);

export const fieldStyles = StyleSheet.create({
  base: {
    borderWidth: FIELD_BORDER,
    borderColor: "transparent",
    borderRadius: radii.xl,
    backgroundColor: cabinet.fieldFill,
    paddingHorizontal: spacing.xl,
  },
  onGrey: {
    borderColor: cabinet.fieldBorderOnGrey,
    backgroundColor: cabinet.surface,
  },
  focused: {
    borderColor: cabinet.text,
    backgroundColor: cabinet.surface,
  },
  invalid: {
    borderColor: cabinet.error,
    backgroundColor: cabinet.fieldErrorFill,
  },
  disabled: {
    backgroundColor: cabinet.fieldFillDisabled,
  },
});

/** Базовий стиль поля з урахуванням фону, на якому воно лежить. */
export function useFieldBase() {
  const onGrey = useContext(FieldOnGreyContext);
  return onGrey ? [fieldStyles.base, fieldStyles.onGrey] : fieldStyles.base;
}
