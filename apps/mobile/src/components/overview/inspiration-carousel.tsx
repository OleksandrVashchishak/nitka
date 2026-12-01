// Фото дошки натхнення на Огляді. Еталон — .cabinet-photo у couple-overview.tsx: кожні 4 с
// наступне фото проявляється поверх попереднього (opacity, 0.8 с). Власні дошки у вебі лежать
// у localStorage браузера, апці недоступні — показуємо стартові (DEFAULT_INSPIRATION_BOARDS).
// Під низом лишається лише попереднє фото, тож у дереві завжди ≤ 2 картинки.
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

import { DEFAULT_INSPIRATION_BOARDS } from "@/lib/inspiration-boards";
import { siteUrl } from "@/lib/site-url";
import { cabinet, radii } from "@/theme";
import { duration, easing } from "@/theme/motion";

const PHOTO_HEIGHT = 278; // .cabinet-photo на мобілці
const SLIDE_INTERVAL_MS = 4000;

const IMAGES = DEFAULT_INSPIRATION_BOARDS.flatMap((board) => board.images).map((path) => siteUrl(path));

type SlideState = { index: number; previous: number | null };

export function InspirationCarousel() {
  const [{ index, previous }, setSlides] = useState<SlideState>({ index: 0, previous: null });

  // Гортаємо лише поки Огляд на екрані.
  useFocusEffect(() => {
    if (IMAGES.length < 2) return;
    const id = setInterval(() => {
      setSlides((current) => ({ index: (current.index + 1) % IMAGES.length, previous: current.index }));
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  });

  if (!IMAGES.length) return null;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Дошка натхнення"
      testID="overview-inspiration"
      onPress={() => router.navigate("/inspiration")}
      style={styles.photo}
    >
      {previous !== null && previous !== index ? <Slide key={IMAGES[previous]} uri={IMAGES[previous]} instant /> : null}
      <Slide key={IMAGES[index]} uri={IMAGES[index]} instant={previous === null} />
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
