// Нижнє меню кабінету (cabinet-bottom-nav.tsx): чотири таби + «Ще» (окремий таб-екран).
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CABINET_TABS } from "@/components/cabinet/cabinet-nav";
import {
  CabinetNavIcon,
  type CabinetNavIconName,
} from "@/icons/cabinet-nav-icon";
import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const BAR_MIN_HEIGHT = 64;
const ICON_SIZE = 24;
const BAR_PADDING_H = 6;
const MORE_ROUTE = "more";

// Низ: індикатор «Home» займає лише ~13pt знизу, тож повний safe-area inset (34pt) + відступ давав забагато порожнього місця.
export function CabinetTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index]?.name;
  const goTo = (name: string) => {
    const route = state.routes.find((item) => item.name === name);
    if (route) navigateToTab(route.key);
  };

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(spacing.md, insets.bottom - spacing.md) }]}
      accessibilityRole="tablist"
      accessibilityLabel="Основна навігація"
    >
      {CABINET_TABS.map((tab) => (
        <TabItem
          key={tab.route}
          label={tab.label}
          icon={tab.icon}
          active={activeRoute === tab.route}
          testID={`tab-${tab.route}`}
          onPress={() => goTo(tab.route)}
        />
      ))}
      <TabItem
        label="Ще"
        icon="more"
        active={activeRoute === MORE_ROUTE}
        testID="tab-more"
        onPress={() => goTo(MORE_ROUTE)}
      />
    </View>
  );
}

type TabItemProps = {
  label: string;
  icon: CabinetNavIconName;
  active: boolean;
  testID: string;
  onPress: () => void;
};

function TabItem({ label, icon, active, testID, onPress }: TabItemProps) {
  const color = active ? cabinet.text : cabinet.navInactive;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      testID={testID}
      style={styles.item}
      onPress={onPress}
    >
      <CabinetNavIcon name={icon} size={ICON_SIZE} color={color} />
      <Text
        variant={active ? "navLabel" : "navLabelInactive"}
        color={color}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "space-around",
    gap: spacing.xxs,
    minHeight: BAR_MIN_HEIGHT,
    paddingTop: spacing.md,
    paddingHorizontal: BAR_PADDING_H,
    borderTopWidth: 1,
    borderTopColor: cabinet.navBorder,
    backgroundColor: cabinet.surface,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xxs,
    borderRadius: radii.lg,
  },
});
