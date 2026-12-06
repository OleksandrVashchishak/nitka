// Порт apps/web/src/components/toast-viewport.tsx. Стан — спільний з вебом
// (`@/lib/toast`, zustand). Тост зверху під безпечною зоною, закривається свайпом
// угору, тапом по ✕ або сам через `duration` (DESIGN-SYSTEM.md, розділ 4).
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useToastStore, type ToastItem, type ToastTone } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { duration, easing, enterFromTop, exitToTop } from "@/theme/motion";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const DEFAULT_DURATION = 4200; // як у вебі
const DISMISS_DISTANCE = 40; // свайп угору, після якого тост закривається
const ICON_SIZE = 32;
const BAR_HEIGHT = 4;
const HIT_SLOP = 12;

const TONES: Record<ToastTone, { color: string; icon: string; label: string }> = {
  success: { color: brand.sage, icon: "✓", label: "Успіх" },
  error: { color: cabinet.toastError, icon: "!", label: "Помилка" },
  info: { color: brand.ink, icon: "i", label: "Інфо" },
};

export function ToastViewport() {
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.viewport, { paddingTop: insets.top + spacing.md }]}>
      {items.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={() => dismiss(item.id)} />
      ))}
    </View>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const tone = TONES[item.tone];
  const dragY = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(onDismiss, item.duration ?? DEFAULT_DURATION);
    return () => clearTimeout(timer);
  }, [item.id, item.duration, onDismiss]);

  const pan = usePanGesture({
    onUpdate: (event) => {
      dragY.set(Math.min(0, event.translationY));
    },
    onDeactivate: (event) => {
      if (event.translationY < -DISMISS_DISTANCE) {
        scheduleOnRN(onDismiss);
      } else {
        dragY.set(withTiming(0, { duration: duration.base, easing: easing.standard }));
      }
    },
  });

  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.get() }],
    opacity: Math.max(0.3, 1 + dragY.get() / 120),
  }));

  return (
    // Появу/зникнення і свайп тримаємо на різних view: інакше layout-анімація
    // перетирає opacity/transform свайпу (попередження Reanimated).
    <Animated.View
      entering={enterFromTop(reduceMotion)}
      exiting={exitToTop(reduceMotion)}
    >
      <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.card, dragStyle]}
        accessibilityLiveRegion="polite"
        testID={`toast-${item.tone}`}
      >
        <View style={[styles.bar, { backgroundColor: tone.color }]} />
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: tone.color }]}>
            <Text variant="bodyStrong" color={cabinet.surface}>
              {tone.icon}
            </Text>
          </View>
          <View style={styles.content}>
            <Text variant="overline" color={brand.inkSoft}>
              {tone.label.toUpperCase()}
            </Text>
            <Text variant="bodyStrong">{item.title}</Text>
            {item.description ? (
              <Text variant="body" color={brand.inkSoft}>
                {item.description}
              </Text>
            ) : null}
          </View>
          {item.action ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={HIT_SLOP}
              onPress={() => {
                item.action?.onClick();
                onDismiss();
              }}
            >
              <Text variant="buttonS" color={brand.wine}>
                {item.action.label}
              </Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onDismiss}>
            <Text variant="bodyMedium" color={cabinet.textMuted}>
              ✕
            </Text>
          </Pressable>
        </View>
      </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  card: {
    overflow: "hidden",
    borderRadius: radii.xxl,
    borderWidth: 1,
    borderColor: cabinet.lineNeutral,
    backgroundColor: cabinet.surface,
    shadowColor: cabinet.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 25,
    shadowOffset: { width: 0, height: 18 },
    elevation: 8,
  },
  bar: {
    height: BAR_HEIGHT,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lx,
  },
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
});
