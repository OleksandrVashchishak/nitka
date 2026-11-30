// Порт apps/web/src/components/ui/field.tsx: підпис + слот під складне поле + підказка.
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";

export type FieldProps = {
  label?: string;
  hint?: string;
  children: ReactNode;
};

export function Field({ label, hint, children }: FieldProps) {
  return (
    <View style={styles.root}>
      {label ? <Text variant="label">{label}</Text> : null}
      {children}
      {hint ? (
        <Text variant="small" color={cabinet.hint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.sm,
  },
});
