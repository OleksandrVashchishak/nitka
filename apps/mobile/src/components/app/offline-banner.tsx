// «Немає зʼєднання» (крок 4.8): плашка зверху під безпечною зоною, поки сервер недосяжний
// (`connection.ts`). Дотики пропускає — екран під нею лишається робочим.
import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { brand, radii, spacing } from "@/theme";
import { enterFromTop, exitToTop } from "@/theme/motion";
import { Text } from "@/ui/text";

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const getOnline = () => onlineManager.isOnline();

export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, getOnline);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  if (online) return null;

  return (
    <View pointerEvents="none" style={[styles.viewport, { paddingTop: insets.top + spacing.xs }]}>
      <Animated.View
        entering={enterFromTop(reduceMotion)}
        exiting={exitToTop(reduceMotion)}
        style={styles.pill}
        accessibilityLiveRegion="polite"
        testID="offline-banner"
      >
        <Text variant="chip" color={brand.lime}>
          Немає зʼєднання
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  pill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: brand.ink,
  },
});
