// Свайп по рядку списку вліво відкриває дії (DESIGN-SYSTEM.md, розділ 4:
// «свайп по рядку + ті самі дії в меню»). На порозі відкриття — haptic.
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import ReanimatedSwipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";

import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

export type SwipeAction = {
  key: string;
  label: string;
  icon: ReactNode;
  /** neutral — лаймова, surface — біла, danger — червона */
  tone: "neutral" | "surface" | "danger";
  onPress: () => void;
};

const ACTION_WIDTH = 84;

type SwipeableRowProps = {
  actions: readonly SwipeAction[];
  children: ReactNode;
  testID?: string;
  /**
   * Фон під рядком (колір сторінки). Потрібен, коли рядок заокруглений: інакше кнопки дій,
   * що лежать під ним, проглядають на кутах.
   */
  rowBackground?: string;
};

export function SwipeableRow({ actions, children, testID, rowBackground }: SwipeableRowProps) {
  const ref = useRef<SwipeableMethods>(null);
  // Поки рядок закритий, кнопки під ним приховані від скрінрідера й тестів (інакше
  // вони «видимі» в дереві для кожного рядка, і пошук за testID влучає не в той).
  const [revealed, setRevealed] = useState(false);
  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootRight={false}
      childrenContainerStyle={rowBackground ? { backgroundColor: rowBackground } : undefined}
      onSwipeableWillOpen={() => {
        haptics.threshold();
        setRevealed(true);
      }}
      onSwipeableClose={() => setRevealed(false)}
      renderRightActions={() => (
        <View
          style={styles.actions}
          accessibilityElementsHidden={!revealed}
          importantForAccessibility={revealed ? "auto" : "no-hide-descendants"}
        >
          {actions.map((action) => (
            <Pressable
              key={action.key}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              testID={testID && revealed ? `${testID}-${action.key}` : undefined}
              style={[styles.action, styles[action.tone]]}
              onPress={() => {
                ref.current?.close();
                action.onPress();
              }}
            >
              {action.icon}
              <Text variant="caption" color={action.tone === "danger" ? cabinet.surface : cabinet.text}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: spacing.xs,
    paddingLeft: spacing.xs,
  },
  action: {
    width: ACTION_WIDTH,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    borderRadius: radii.xs,
  },
  neutral: {
    backgroundColor: brand.lime,
  },
  surface: {
    backgroundColor: cabinet.surface,
  },
  danger: {
    backgroundColor: cabinet.danger,
  },
});
