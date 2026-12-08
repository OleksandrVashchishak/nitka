import { Tabs } from "expo-router";

import { CABINET_TABS } from "@/components/cabinet/cabinet-nav";
import { CabinetTabBar } from "@/components/cabinet/cabinet-tab-bar";

// Expo Router 58 показує лише оголошені екрани.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <CabinetTabBar {...props} />}>
      {CABINET_TABS.map((tab) => (
        <Tabs.Screen key={tab.route} name={tab.route} />
      ))}
      {/* «Ще» — окремий таб-екран (Figma mobile-more), не шторка */}
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
