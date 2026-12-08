// Екран «Ще» (Figma: mobile-more). Окремий таб із нижнім меню, як інші розділи;
// пункт відкриває розділ у native stack поверх табів (свайп назад).
import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MORE_LINKS } from "@/components/cabinet/cabinet-nav";
import { CabinetNavIcon } from "@/icons/cabinet-nav-icon";
import { cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const ICON_SIZE = 20;

export function MoreScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-more">
      <ScreenGlow />
      <View style={styles.topBar}>
        <Text variant="moreTitle" accessibilityRole="header">
          Ще
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {MORE_LINKS.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="link"
            testID={`more-${String(item.href).slice(1)}`}
            style={styles.item}
            onPress={() => router.push(item.href)}
          >
            <CabinetNavIcon name={item.icon} size={ICON_SIZE} />
            <Text variant="moreItem">{item.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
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
  list: {
    padding: spacing.xl,
    gap: spacing.x3,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.ml,
    borderRadius: radii.md,
  },
});
