// Спільний вигляд полів форм (текст, дата, дропдаун, багаторядкове): м'яка сіра заливка без
// рамки; у фокусі чи відкритому дропдауні — біле поле з чорною рамкою; помилка — червона рамка.
import { StyleSheet } from "react-native";

import { cabinet, radii, spacing } from "@/theme";

export const FIELD_HEIGHT = 48;
const FIELD_BORDER = 1.5;

export const fieldStyles = StyleSheet.create({
  base: {
    borderWidth: FIELD_BORDER,
    borderColor: "transparent",
    borderRadius: radii.xl,
    backgroundColor: cabinet.fieldFill,
    paddingHorizontal: spacing.xl,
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
