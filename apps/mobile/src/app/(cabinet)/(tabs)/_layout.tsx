import { Tabs } from "expo-router";
import { Easing } from "react-native";

import { CABINET_TABS } from "@/components/cabinet/cabinet-nav";
import { CabinetTabBar } from "@/components/cabinet/cabinet-tab-bar";
import { duration } from "@/theme/motion";

// Зміна табу — короткий crossfade (а не різкий стрибок), крива = easing.standard.
// Таби на Animated з react-native, тож Easing звідти, а не з Reanimated.
const TAB_FADE = {
  animation: "fade",
  transitionSpec: { animation: "timing", config: { duration: duration.base, easing: Easing.bezier(0.2, 0, 0, 1) } },
} as const;

// Expo Router 58 показує лише оголошені екрани.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, ...TAB_FADE }} tabBar={(props) => <CabinetTabBar {...props} />}>
      {CABINET_TABS.map((tab) => (
        <Tabs.Screen key={tab.route} name={tab.route} />
      ))}
      {/* «Ще» — окремий таб-екран (Figma mobile-more), не шторка */}
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
