// Нижнє меню кабінету (cabinet-bottom-nav.tsx): чотири таби + «Ще», що відкриває шторку.
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CABINET_TABS } from "@/components/cabinet/cabinet-nav";
import { MoreSheet } from "@/components/cabinet/more-sheet";
import { CabinetNavIcon, type CabinetNavIconName } from "@/icons/cabinet-nav-icon";
import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const BAR_MIN_HEIGHT = 64;
const ICON_SIZE = 24;
const BAR_PADDING_H = 6;

export function CabinetTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [moreOpen, setMoreOpen] = useState(false);
  const activeRoute = state.routes[state.index]?.name;

  return (
    <>
      <View
        style={[styles.bar, { paddingBottom: spacing.md + insets.bottom }]}
        accessibilityRole="tablist"
        accessibilityLabel="Основна навігація"
      >
        {CABINET_TABS.map((tab) => {
          const active = !moreOpen && activeRoute === tab.route;
          return (
            <TabItem
              key={tab.route}
              label={tab.label}
              icon={tab.icon}
              active={active}
              testID={`tab-${tab.route}`}
              onPress={() => {
                setMoreOpen(false);
                const route = state.routes.find((item) => item.name === tab.route);
                if (route) navigateToTab(route.key);
              }}
            />
          );
        })}
        <TabItem
          label="Ще"
          icon="more"
          active={moreOpen}
          testID="tab-more"
          onPress={() => setMoreOpen((open) => !open)}
        />
      </View>
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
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
      <Text variant="navLabel" color={color} numberOfLines={1}>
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
