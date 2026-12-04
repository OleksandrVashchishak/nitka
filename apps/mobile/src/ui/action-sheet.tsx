// Меню дій рядка — мобільна заміна cabinet-context-menu.tsx (рішення кроку 1.6:
// шторка дій, однаково по всій апці). Пункти, роздільники, підписи груп, активний пункт.
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CheckIcon } from "@/icons/list-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";

export type ActionSheetItem =
  | {
      kind?: "item";
      key: string;
      label: string;
      icon?: ReactNode;
      danger?: boolean;
      active?: boolean;
      disabled?: boolean;
      /** Плашка справа («Скоро буде!» у меню «Дизайн для друку»). */
      badge?: string;
      onPress: () => void;
    }
  | { kind: "divider"; key: string }
  | { kind: "label"; key: string; label: string };

type ActionSheetProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  items: readonly ActionSheetItem[];
  testID?: string;
};

const ITEM_PADDING_V = 14;
const ICON_SLOT = 24;

export function ActionSheet({ open, onClose, title, items, testID }: ActionSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} testID={testID}>
      {title ? (
        <Text variant="subheading" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      ) : null}
      {items.map((item) => {
        if (item.kind === "divider") return <View key={item.key} style={styles.divider} />;
        if (item.kind === "label") {
          return (
            <Text key={item.key} variant="small" color={cabinet.textMuted} style={styles.label}>
              {item.label}
            </Text>
          );
        }
        return (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityState={{ disabled: item.disabled, selected: item.active }}
            disabled={item.disabled}
            testID={testID ? `${testID}-${item.key}` : undefined}
            style={({ pressed }) => [styles.item, pressed && styles.pressed, item.disabled && styles.disabled]}
            onPress={() => {
              onClose();
              item.onPress();
            }}
          >
            {item.icon ? <View style={styles.icon}>{item.icon}</View> : null}
            <Text variant="bodyMedium" color={item.danger ? cabinet.danger : cabinet.text} style={styles.itemText}>
              {item.label}
            </Text>
            {item.badge ? (
              <View style={styles.badge}>
                <Text variant="seatPlanBadge" color={brand.wine}>
                  {item.badge}
                </Text>
              </View>
            ) : null}
            {item.active ? <CheckIcon size={16} /> : null}
          </Pressable>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  divider: {
    height: 1,
    marginVertical: spacing.sm,
    marginHorizontal: spacing.xl,
    backgroundColor: cabinet.lineNeutral,
  },
  label: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: ITEM_PADDING_V,
    paddingHorizontal: spacing.xl,
  },
  // Мінімальна ширина, а не фіксована: дві аватарки «Обоє» ширші за одну іконку.
  icon: {
    minWidth: ICON_SLOT,
    alignItems: "center",
  },
  itemText: {
    flex: 1,
  },
  pressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
  // .seat-plan-print-dropdown__badge: 4px 10px, пігулка; у шторці — на світлому фоні.
  badge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.ml,
    borderRadius: radii.pill,
    backgroundColor: cabinet.surfaceMuted,
  },
  disabled: {
    opacity: 0.5,
  },
});
