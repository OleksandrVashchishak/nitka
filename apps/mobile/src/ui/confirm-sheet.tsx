// Порт delete-confirm-modal.tsx: у вебі — модалка по центру, в апці — шторка
// (DESIGN-SYSTEM.md, розділ 4). Тексти й кнопки — як у вебі.
import { StyleSheet, View } from "react-native";

import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";

type ConfirmSheetProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function ConfirmSheet({
  open,
  title,
  description,
  confirmLabel = "Так, видалити",
  cancelLabel = "Скасувати",
  loading,
  onClose,
  onConfirm,
}: ConfirmSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} testID="confirm-sheet">
      <View style={styles.body}>
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        <Text color={cabinet.textSubtle}>{description}</Text>
        <View style={styles.actions}>
          <Button tone="ink" size="m" fullWidth loading={loading} testID="confirm-yes" onPress={onConfirm}>
            {confirmLabel}
          </Button>
          <Button tone="ghost" size="m" fullWidth disabled={loading} testID="confirm-cancel" onPress={onClose}>
            {cancelLabel}
          </Button>
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
  },
  actions: {
    gap: spacing.lg,
    marginTop: spacing.lg,
  },
});
