// Картка «готовність весілля». Еталон — .cabinet-side-progress у couple-overview.tsx і
// use-animated-progress.ts: відсоток «набігає», смуга заповнюється (0.9 с, та сама крива).
// Смуга — повна ширина зі зсувом translateX у треку з overflow: hidden (анімуємо лише transform).
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { brand, cabinet, radii, spacing } from "@/theme";
import { duration, easing } from "@/theme/motion";
import { Text } from "@/ui/text";

const MIN_HEIGHT = 119;
const BAR_HEIGHT = 8; // Figma mobile-dashboard
const TITLE_GAP = 6;

type Props = { done: number; total: number; remaining: number; progress: number };

export function ReadinessCard({ done, total, remaining, progress }: Props) {
  const target = Math.min(100, Math.max(0, progress));
  const reduceMotion = useReducedMotion();
  const value = useSharedValue(0);
  const trackWidth = useSharedValue(0);
  const [displayPercent, setDisplayPercent] = useState(0);

  useEffect(() => {
    value.set(reduceMotion ? target : withTiming(target, { duration: duration.progress, easing: easing.progress }));
  }, [reduceMotion, target, value]);

  useAnimatedReaction(
    () => Math.round(value.get()),
    (next, prev) => {
      if (next !== prev) scheduleOnRN(setDisplayPercent, next);
    },
  );

  // До першого виміру треку смугу ховаємо, інакше на мить видно повну.
  const barStyle = useAnimatedStyle(() => ({
    opacity: trackWidth.get() > 0 ? 1 : 0,
    transform: [{ translateX: -trackWidth.get() * (1 - value.get() / 100) }],
  }));

  return (
    <View
      style={styles.card}
      testID="overview-readiness"
      accessible
      accessibilityLabel={`Готовність весілля ${target}%, виконано ${done} з ${total}`}
    >
      <View style={styles.head}>
        <View style={styles.title}>
          <Text variant="progressValue" color={brand.lime}>{`${displayPercent}%`}</Text>
          <Text variant="labelM" color={brand.lime} style={styles.shrink}>
            готовність весілля
          </Text>
        </View>
        <Text variant="ratio" color={brand.lime}>{`${done}/${total}`}</Text>
      </View>
      <View style={styles.track} onLayout={(event) => trackWidth.set(event.nativeEvent.layout.width)}>
        <Animated.View style={[styles.bar, barStyle]} />
      </View>
      <View style={styles.meta}>
        <Text variant="labelM" color={brand.lime}>{`${done} виконано`}</Text>
        <Text variant="labelM" color={brand.lime}>{`${remaining} залишилось`}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: MIN_HEIGHT,
    gap: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.progress,
    boxShadow: cabinet.readinessShadow,
  },
  head: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  title: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: TITLE_GAP,
    flexShrink: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  track: {
    height: BAR_HEIGHT,
    overflow: "hidden",
    borderRadius: radii.pill,
    backgroundColor: cabinet.progressTrack,
  },
  bar: {
    height: "100%",
    borderRadius: radii.pill,
    backgroundColor: brand.blaze,
  },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
