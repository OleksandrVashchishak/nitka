// Фото дошки натхнення на Огляді. Еталон — .cabinet-photo у couple-overview.tsx: кожні 4 с
// наступне фото проявляється поверх попереднього (opacity, 0.8 с). Власні фото з дошок,
// а поки їх немає — стартові (inspirationShowcase).
// Під низом лишається лише попереднє фото, тож у дереві завжди ≤ 2 картинки.
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

import { useInspirationBoards } from "@/components/inspiration/use-inspiration";
import { imageUrl } from "@/lib/image-url";
import { inspirationShowcase } from "@/lib/inspiration-boards";
import { cabinet, radii } from "@/theme";
import { duration, easing } from "@/theme/motion";
import { Pressable } from "@/ui/pressable";

const PHOTO_HEIGHT = 278; // .cabinet-photo на мобілці
const SLIDE_INTERVAL_MS = 4000;

type SlideState = { index: number; previous: number | null };

export function InspirationCarousel() {
  const boards = useInspirationBoards().data;
  const images = inspirationShowcase(boards ?? []).map(imageUrl);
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
      style={styles.photo}
    >
      {previous !== null && previous !== index ? <Slide key={images[previous]} uri={images[previous]} instant /> : null}
      <Slide key={images[index]} uri={images[index]} instant={previous === null} />
    </Pressable>
  );
}

function Slide({ uri, instant }: { uri: string; instant: boolean }) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(instant ? 1 : 0);

  useEffect(() => {
    opacity.set(reduceMotion ? 1 : withTiming(1, { duration: duration.crossfade, easing: easing.ease }));
  }, [opacity, reduceMotion]);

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
  image: {
    flex: 1,
  },
});
