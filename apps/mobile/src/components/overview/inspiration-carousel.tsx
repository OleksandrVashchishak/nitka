// Фото дошки натхнення на Огляді. Еталон — .cabinet-photo у couple-overview.tsx: кожні 4 с
// наступне фото проявляється поверх попереднього (opacity, 0.8 с). Власні фото з дошок,
// а поки їх немає — стартові (inspirationShowcase).
// Під низом лишається лише попереднє фото, тож у дереві завжди ≤ 2 картинки.
// Figma mobile-dashboard: власні фото — висота 324; стартові — 278 і кнопка «Побудувати
// спільну дошку натхнення» внизу.
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { useInspirationBoards } from "@/components/inspiration/use-inspiration";
import { imageUrl } from "@/lib/image-url";
import { inspirationShowcase } from "@/lib/inspiration-boards";
import { cabinet, radii, spacing } from "@/theme";
import { duration, easing, keepFade } from "@/theme/motion";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

const PHOTO_HEIGHT = 324;
const STARTER_PHOTO_HEIGHT = 278;
const STARTER_IMAGES = new Set(inspirationShowcase([]));
const CTA_PADDING_V = 10;
const SLIDE_INTERVAL_MS = 4000;

type SlideState = { index: number; previous: number | null };

export function InspirationCarousel() {
  const boards = useInspirationBoards().data;
  const showcase = inspirationShowcase(boards ?? []);
  const starter = !showcase.some((src) => !STARTER_IMAGES.has(src));
  const images = showcase.map(imageUrl);
  const count = images.length;
  const [slides, setSlides] = useState<SlideState>({ index: 0, previous: null });
  // Список міг скоротитись (фото видалили) — тримаємось у межах.
  const index = slides.index % count;
  const previous = slides.previous === null ? null : slides.previous % count;

  // Гортаємо лише поки Огляд на екрані.
  useFocusEffect(() => {
    if (count < 2) return;
    const id = setInterval(() => {
      setSlides((current) => ({ index: (current.index + 1) % count, previous: current.index % count }));
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  });

  return (
    <Pressable feedback="scale"
      accessibilityRole="link"
      accessibilityLabel="Дошка натхнення"
      testID="overview-inspiration"
      onPress={() => router.navigate("/inspiration")}
      style={[styles.photo, starter && styles.starterPhoto]}
    >
      {previous !== null && previous !== index ? <Slide key={images[previous]} uri={images[previous]} instant /> : null}
      <Slide key={images[index]} uri={images[index]} instant={previous === null} />
      {starter ? (
        <View style={styles.cta}>
          <Text variant="buttonM" color={cabinet.textStrong} numberOfLines={1}>
            Побудувати спільну дошку натхнення
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function Slide({ uri, instant }: { uri: string; instant: boolean }) {
  const opacity = useSharedValue(instant ? 1 : 0);

  useEffect(() => {
    opacity.set(withTiming(1, { duration: duration.crossfade, easing: easing.ease, ...keepFade }));
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={{ uri }} style={styles.image} contentFit="cover" accessible={false} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  photo: {
    height: PHOTO_HEIGHT,
    overflow: "hidden",
    borderRadius: radii.lg,
    backgroundColor: cabinet.photoBackground,
    boxShadow: cabinet.cardShadow,
  },
  starterPhoto: {
    height: STARTER_PHOTO_HEIGHT,
  },
  image: {
    flex: 1,
  },
  cta: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    alignItems: "center",
    paddingVertical: CTA_PADDING_V,
    paddingHorizontal: spacing.x3,
    borderRadius: radii.x3,
    backgroundColor: cabinet.surface,
  },
});
