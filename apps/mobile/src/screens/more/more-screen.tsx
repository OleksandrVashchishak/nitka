// Екран «Ще» (Figma: mobile-more). Окремий таб із нижнім меню, як інші розділи;
// пункт відкриває розділ у native stack поверх табів (свайп назад).
// Зверху інструменти планування, під лінією — службові пункти, дрібніші й тихіші.
import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MORE_LINKS, type MoreLink } from "@/components/cabinet/cabinet-nav";
import { CabinetNavIcon } from "@/icons/cabinet-nav-icon";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const ICON_SIZE = 20;
const SERVICE_ICON_SIZE = 18;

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
        <View style={styles.list}>
          {TOOLS.map((item) => (
            <MoreItem key={item.label} item={item} />
          ))}
        </View>
        <View style={styles.divider} />
        <View style={styles.serviceList}>
          {SERVICE.map((item) => (
            <MoreItem key={item.label} item={item} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MoreItem({ item }: { item: MoreLink }) {
  const service = item.service === true;
  return (
    <Pressable
      accessibilityRole="link"
      testID={`more-${String(item.href).slice(1)}`}
      style={[styles.item, service && styles.serviceItem]}
      onPress={() => router.push(item.href)}
    >
      <CabinetNavIcon
        name={item.icon}
        size={service ? SERVICE_ICON_SIZE : ICON_SIZE}
        color={service ? brand.inkSoft : cabinet.text}
      />
      <Text variant={service ? "moreServiceItem" : "moreItem"} color={service ? brand.inkSoft : undefined}>
        {item.label}
      </Text>
    </Pressable>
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
    padding: spacing.xl,
  },
  list: {
    gap: spacing.x3,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.xxl,
    marginHorizontal: spacing.lg,
    backgroundColor: cabinet.divider,
  },
  serviceList: {
    gap: spacing.md,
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
  serviceItem: {
    gap: spacing.ml,
    paddingVertical: spacing.md,
  },
});
