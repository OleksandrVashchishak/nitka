// Меню «Ще» (cabinet-more-menu.tsx). У вебі — панель справа, в апці — шторка;
// пункт відкриває розділ у native stack (свайп назад).
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { MORE_LINKS } from "@/components/cabinet/cabinet-nav";
import { CabinetNavIcon } from "@/icons/cabinet-nav-icon";
import { cabinet, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";

type MoreSheetProps = {
  open: boolean;
  onClose: () => void;
};

const ITEM_PADDING_V = 21; // .cabinet-more-item: padding 21px 4px

export function MoreSheet({ open, onClose }: MoreSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} backgroundColor={cabinet.moreBackground} testID="more-sheet">
      <View style={styles.panel}>
        <Text variant="moreTitle" accessibilityRole="header" style={styles.title}>
          Ще
        </Text>
        <View style={styles.list}>
          {MORE_LINKS.map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="link"
              testID={`more-${String(item.href).slice(1)}`}
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
              onPress={() => {
                onClose();
                router.push(item.href);
              }}
            >
              <CabinetNavIcon name={item.icon} size={20} />
              <Text variant="moreItem">{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
  },
  title: {
    marginBottom: spacing.xxl,
  },
  list: {
    gap: spacing.xs,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: ITEM_PADDING_V,
    paddingHorizontal: spacing.xs,
  },
  itemPressed: {
    opacity: 0.6,
  },
});
