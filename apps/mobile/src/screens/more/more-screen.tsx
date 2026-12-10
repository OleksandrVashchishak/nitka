// Екран «Ще» (Figma: mobile-more). Окремий таб із нижнім меню, як інші розділи;
// пункт відкриває розділ у native stack поверх табів (свайп назад).
// Дві білі картки на сірому фоні (інструменти планування і службові пункти), рядки розділені лініями.
import { router } from "expo-router";
import { Fragment } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MORE_LINKS, type MoreLink } from "@/components/cabinet/cabinet-nav";
import { CabinetNavIcon } from "@/icons/cabinet-nav-icon";
import { cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const ICON_SIZE = 20;
const ROW_HEIGHT = 56;

const TOOLS = MORE_LINKS.filter((item) => !item.service);
const SERVICE = MORE_LINKS.filter((item) => item.service);

export function MoreScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-more">
      <ScreenGlow />
      <View style={styles.topBar}>
        <Text variant="moreTitle" accessibilityRole="header">
          Ще
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <MoreGroup items={TOOLS} />
        <MoreGroup items={SERVICE} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MoreGroup({ items }: { items: readonly MoreLink[] }) {
  return (
    <View style={styles.card}>
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 ? <View style={styles.separator} /> : null}
          <Pressable
            accessibilityRole="link"
            testID={`more-${String(item.href).slice(1)}`}
            style={({ pressed }) => [
              styles.item,
              pressed && styles.itemPressed,
            ]}
            onPress={() => router.push(item.href)}
          >
            <CabinetNavIcon name={item.icon} size={ICON_SIZE} />
            <Text variant="moreItem">{item.label}</Text>
          </Pressable>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  topBar: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.lg,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  card: {
    overflow: "hidden",
    borderRadius: radii.xxl,
    backgroundColor: cabinet.surface,
  },
  // Лінія між рядками з відступами по краях картки
  separator: {
    height: 1,
    marginHorizontal: spacing.lg,
    backgroundColor: cabinet.divider,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    height: ROW_HEIGHT,
    paddingHorizontal: spacing.lg,
  },
  itemPressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
});
