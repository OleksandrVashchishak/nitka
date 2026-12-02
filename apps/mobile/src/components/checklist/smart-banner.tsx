// Банер «Розумне планування весілля» під списком Завдань. Еталон — .cabinet-smart-banner у
// couple-checklist-page.tsx + cabinet.scss (≤767px: padding 20, кнопка на всю ширину).
import { Pressable, StyleSheet } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { CloseIcon } from "@/icons/list-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { duration, easing } from "@/theme/motion";
import { Text } from "@/ui/text";

const TOP = spacing.xxl; // margin-top: 20px
const RADIUS = 20;
const TEXT_RIGHT = 36; // місце під хрестик
const TITLE_BOTTOM = 10;
const CTA_HEIGHT = 44;
const CLOSE_SIZE = 28;
const CLOSE_OFFSET = spacing.xl; // top/right: 16px
const PRESSED_OPACITY = 0.85;
const HIT_SLOP = 8;

type Props = {
  onStart: () => void;
  onDismiss: () => void;
};

export function SmartBanner({ onStart, onDismiss }: Props) {
  return (
    <Animated.View
      entering={FadeIn.duration(duration.base).easing(easing.enter)}
      exiting={FadeOut.duration(duration.exit).easing(easing.exit)}
      style={styles.banner}
      accessibilityLabel="Розумне планування"
      testID="checklist-smart-banner"
    >
      <Text variant="bannerTitle" color={cabinet.text} accessibilityRole="header" style={styles.title}>
        Розумне планування весілля
      </Text>
      <Text variant="bannerText" color={cabinet.bannerText} style={styles.text}>
        Ми зібрали завдання, які найчастіше виникають під час підготовки до весілля. Оберіть потрібні — і створіть свій
        персональний план без зайвого.
      </Text>
      <Pressable
        accessibilityRole="button"
        testID="checklist-smart-start"
        style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
        onPress={onStart}
      >
        <Text variant="label" color={cabinet.surface}>
          Почати розумне планування
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Закрити"
        hitSlop={HIT_SLOP}
        testID="checklist-smart-dismiss"
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        onPress={onDismiss}
      >
        <CloseIcon color={cabinet.text} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginTop: TOP,
    padding: spacing.xxl,
    borderRadius: RADIUS,
    backgroundColor: brand.lime,
  },
  title: {
    marginRight: TEXT_RIGHT,
    marginBottom: TITLE_BOTTOM,
  },
  text: {
    marginRight: TEXT_RIGHT,
    marginBottom: spacing.xxl,
  },
  cta: {
    height: CTA_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: brand.ink,
  },
  close: {
    position: "absolute",
    top: CLOSE_OFFSET,
    right: CLOSE_OFFSET,
    width: CLOSE_SIZE,
    height: CLOSE_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
