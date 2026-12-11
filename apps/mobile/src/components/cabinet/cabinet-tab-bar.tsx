// Нижнє меню кабінету (cabinet-bottom-nav.tsx): чотири таби + «Ще» (окремий таб-екран).
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CABINET_TABS } from "@/components/cabinet/cabinet-nav";
import {
  CabinetNavIcon,
  type CabinetNavIconName,
} from "@/icons/cabinet-nav-icon";
import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";
import { duration, easing, keepFade, spring } from "@/theme/motion";

const BAR_MIN_HEIGHT = 64;
const ICON_SIZE = 24;
const BAR_PADDING_H = 6;
const MORE_ROUTE = "more";
const ICON_BREATH = 1.08; // «вдих» іконки, що стала активною

// Низ: індикатор «Home» займає лише ~13pt знизу, тож повний safe-area inset (34pt) + відступ давав забагато порожнього місця.
// Тап по табу шле `tabPress`, як стандартний таб-бар: повторний тап по активному табу
// прокручує його екран нагору (useScrollToTop на екрані).
export function CabinetTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const activeKey = state.routes[state.index]?.key;
  const activeRoute = state.routes[state.index]?.name;
  const goTo = (name: string) => {
    const route = state.routes.find((item) => item.name === name);
    if (!route) return;
    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (route.key !== activeKey && !event.defaultPrevented) navigateToTab(route.key);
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
      <TabIcon name={icon} active={active} />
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

// Колір іконки перетікає (активна копія поверх неактивної), а іконка, що стала активною,
// робить ледь помітний «вдих». Без haptic: системні таби iOS його не мають.
function TabIcon({ name, active }: { name: CabinetNavIconName; active: boolean }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(active ? 1 : 0);
  const breath = useSharedValue(1);
  const mounted = useRef(false);

  useEffect(() => {
    progress.set(withTiming(active ? 1 : 0, { duration: duration.fast, easing: easing.standard, ...keepFade }));
    if (active && mounted.current && !reduceMotion) {
      breath.set(
        withSequence(
          withTiming(ICON_BREATH, { duration: duration.fast, easing: easing.standard }),
          withSpring(1, spring.settle),
        ),
      );
    }
    mounted.current = true;
  }, [active, breath, progress, reduceMotion]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: breath.get() }] }));
  const activeStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <Animated.View style={[styles.icon, iconStyle]}>
      <CabinetNavIcon name={name} size={ICON_SIZE} color={cabinet.navInactive} />
      <Animated.View style={[styles.iconActive, activeStyle]}>
        <CabinetNavIcon name={name} size={ICON_SIZE} color={cabinet.text} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  icon: { width: ICON_SIZE, height: ICON_SIZE },
  iconActive: { position: "absolute", top: 0, left: 0 },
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
