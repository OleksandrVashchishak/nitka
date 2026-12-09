// Порт apps/web/src/components/toast-viewport.tsx. Стан — спільний з вебом
// (`@/lib/toast`, zustand). Тост зверху під безпечною зоною, закривається свайпом
// угору або сам через `duration`. Успіх/інфо — компактна пілюля на ~2 с без ✕,
// помилка — велика картка з ✕ (DESIGN-SYSTEM.md, розділ 4).
import { useEffect } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { scheduleOnRN } from "react-native-worklets";

import { useToastStore, type ToastItem, type ToastTone } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { duration, easing, enterFromTop, exitToTop } from "@/theme/motion";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const DEFAULT_DURATION = 4200; // помилки: їх треба встигнути прочитати
const PILL_DURATION = 2200; // підтвердження — коротка пілюля, як у системних апках
const DISMISS_DISTANCE = 40; // свайп угору, після якого тост закривається
const ICON_SIZE = 32;
const PILL_ICON_SIZE = 24;
const HIT_SLOP = 12;

/** Успіх та інфо — компактна пілюля; помилка — велика картка з текстом і ✕. */
const TONES: Record<ToastTone, { background: string; color: string; icon: string }> = {
  success: { background: brand.lime, color: brand.ink, icon: "✓" },
  error: { background: cabinet.toastError, color: cabinet.surface, icon: "!" },
  info: { background: brand.ink, color: cabinet.surface, icon: "i" },
};

export function ToastViewport() {
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);
  const insets = useSafeAreaInsets();

  const list = (
    <View pointerEvents="box-none" style={[styles.viewport, { paddingTop: insets.top + spacing.md }]}>
      {items.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={() => dismiss(item.id)} />
      ))}
    </View>
  );

  // iOS: шторки (gorhom) і RN Modal малюються над кореневим в'ю, тож тост ховався під ними.
  // FullWindowOverlay піднімає його над усім; жестам (свайп угору) там потрібен свій root.
  if (Platform.OS !== "ios") return list;
  return (
    <FullWindowOverlay>
      <GestureHandlerRootView pointerEvents="box-none" style={styles.overlay}>
        {list}
      </GestureHandlerRootView>
    </FullWindowOverlay>
  );
}

function ToneIcon({ tone, size }: { tone: (typeof TONES)[ToastTone]; size: number }) {
  return (
    <View style={[styles.icon, { width: size, height: size, borderRadius: size / 2, backgroundColor: tone.background }]}>
      <Text variant="bodyStrong" color={tone.color}>
        {tone.icon}
      </Text>
    </View>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const tone = TONES[item.tone];
  const dragY = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  const isPill = item.tone !== "error";
  // пілюлю з поясненням («Підтвердь email…») тримаємо довше, щоб устигнути прочитати
  const shown = item.duration ?? (isPill && !item.description ? PILL_DURATION : DEFAULT_DURATION);
  useEffect(() => {
    const timer = setTimeout(onDismiss, shown);
    return () => clearTimeout(timer);
  }, [item.id, shown, onDismiss]);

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
        style={[isPill ? styles.pill : styles.card, dragStyle]}
        accessibilityLiveRegion="polite"
        testID={`toast-${item.tone}`}
      >
        {isPill ? (
          <View style={styles.pillRow}>
            <ToneIcon tone={tone} size={PILL_ICON_SIZE} />
            <View style={styles.pillText}>
              <Text variant="bodyStrong" numberOfLines={2}>
                {item.title}
              </Text>
              {item.description ? (
                <Text variant="small" color={cabinet.textSubtle}>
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
                <Text variant="buttonS" color={cabinet.link} style={styles.actionLabel}>
                  {item.action.label}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.row}>
            <ToneIcon tone={tone} size={ICON_SIZE} />
            <View style={styles.content}>
              <Text variant="bodyStrong">{item.title}</Text>
              {item.description ? (
                <Text variant="body" color={brand.inkSoft}>
                  {item.description}
                </Text>
              ) : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onDismiss}>
              <Text variant="bodyMedium" color={cabinet.textMuted}>
                ✕
              </Text>
            </Pressable>
          </View>
        )}
      </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  actionLabel: { textDecorationLine: "underline" },
  overlay: { flex: 1 },
  viewport: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  card: {
    borderRadius: radii.xxl,
    borderWidth: 1,
    borderColor: cabinet.lineNeutral,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  pill: {
    alignSelf: "center",
    maxWidth: "100%",
    borderRadius: radii.x4,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  pillRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.ml,
    paddingLeft: spacing.ml,
    paddingRight: spacing.xl,
  },
  pillText: {
    flexShrink: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lx,
  },
  icon: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
});
