// Шапка й низ шторок підрядників: заголовок з ✕ і «Скасувати / Зберегти» в один ряд
// (.cabinet-vendors-drawer, .cabinet-vendors-plan-modal на ≤767px).
import { StyleSheet, View } from "react-native";

import { CloseIcon } from "@/icons/list-icons";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HIT_SLOP = 12;

export function SheetHead({
  title,
  subtitle,
  onClose,
  testID,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  /** Кнопка ✕ отримує `<testID>-close` */
  testID?: string;
}) {
  return (
    <View style={styles.head}>
      <View style={styles.titleRow}>
        {/* flex: на Android курсив у тісно виміряному тексті губить друге слово */}
        <Text variant="heading" accessibilityRole="header" style={styles.flex}>
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрити"
          hitSlop={HIT_SLOP}
          testID={testID ? `${testID}-close` : undefined}
          onPress={onClose}
        >
          <CloseIcon />
        </Pressable>
      </View>
      {subtitle ? (
        <Text variant="captionMedium" color={cabinet.textMuted}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

type SheetActionsProps = {
  saving: boolean;
  loadingText?: string;
  testID: string;
  saveDisabled?: boolean;
  onCancel: () => void;
  onSave: () => void;
};

export function SheetActions({ saving, loadingText, testID, saveDisabled, onCancel, onSave }: SheetActionsProps) {
  return (
    <View style={styles.actions}>
      <View style={styles.flex}>
        <Button tone="ghost" size="m" fullWidth testID={`${testID}-cancel`} onPress={onCancel}>
          Скасувати
        </Button>
      </View>
      <View style={styles.flex}>
        <Button
          tone="ink"
          size="m"
          fullWidth
          loading={saving}
          disabled={saveDisabled}
          loadingText={loadingText}
          testID={`${testID}-save`}
          onPress={onSave}
        >
          Зберегти
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.lineNeutral,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
  },
  flex: {
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.ml,
  },
});
