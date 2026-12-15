// Одне фото переглядача: щипок і подвійний тап — зум, при зумі — рух пальцем,
// без зуму — свайп вниз закриває, тап — показати / сховати кнопки.
import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { imageUrl } from "@/lib/image-url";
import { duration, spring } from "@/theme/motion";

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const ZOOMED = 1.01;
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 900;
const AXIS_LOCK = 12;
// Тап — лише якщо палець майже не рухався: без межі RNGH рахує тапом будь-який дотик до 500 мс,
// і швидкий свайп на сусіднє фото ще й ховав кнопки перегляду (QA-BUGS №22).
const TAP_SLOP = 10;

type Size = { width: number; height: number };

type ZoomablePhotoProps = {
  src: string;
  page: Size;
  /** Скільки протягнуто вниз (0…1) — фон переглядача тьмяніє */
  dismissProgress: SharedValue<number>;
  onZoomChange: (zoomed: boolean) => void;
  onTap: () => void;
  onDismiss: () => void;
};

/** Розмір фото з `contain` у сторінці. */
function fitted(page: Size, aspect: number): Size {
  "worklet";
  if (!aspect) return page;
  return page.width / page.height > aspect
    ? { width: page.height * aspect, height: page.height }
    : { width: page.width, height: page.width / aspect };
}

function clamp(value: number, limit: number) {
  "worklet";
  return Math.min(Math.max(value, -limit), limit);
}

export function ZoomablePhoto({ src, page, dismissProgress, onZoomChange, onTap, onDismiss }: ZoomablePhotoProps) {
  const [zoomed, setZoomed] = useState(false);
  const aspect = useSharedValue(0);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const dragY = useSharedValue(0);
  const start = useSharedValue({ scale: 1, x: 0, y: 0, focalX: 0, focalY: 0 });

  function reportZoom(next: boolean) {
    setZoomed(next);
    onZoomChange(next);
  }

  /** Межі зсуву, щоб край фото не відходив від краю екрана. */
  function limits(nextScale: number) {
    "worklet";
    const size = fitted(page, aspect.get());
    return {
      x: Math.max(0, (size.width * nextScale - page.width) / 2),
      y: Math.max(0, (size.height * nextScale - page.height) / 2),
    };
  }

  function settle(nextScale: number, nextX: number, nextY: number) {
    "worklet";
    const bounded = Math.min(Math.max(nextScale, 1), MAX_SCALE);
    const limit = limits(bounded);
    scale.set(withSpring(bounded, spring.settle));
    x.set(withSpring(clamp(nextX, limit.x), spring.settle));
    y.set(withSpring(clamp(nextY, limit.y), spring.settle));
    scheduleOnRN(reportZoom, bounded > ZOOMED);
  }

  const pinch = usePinchGesture({
    onActivate: (e) => {
      start.set({
        scale: scale.get(),
        x: x.get(),
        y: y.get(),
        focalX: e.focalX - page.width / 2,
        focalY: e.focalY - page.height / 2,
      });
    },
    onUpdate: (e) => {
      const from = start.get();
      const next = Math.min(Math.max(from.scale * e.scale, 0.8), MAX_SCALE * 1.2);
      const focalX = e.focalX - page.width / 2;
      const focalY = e.focalY - page.height / 2;
      // Точка під пальцями лишається під пальцями.
      scale.set(next);
      x.set(focalX - (next / from.scale) * (from.focalX - from.x));
      y.set(focalY - (next / from.scale) * (from.focalY - from.y));
    },
    onDeactivate: () => {
      settle(scale.get(), x.get(), y.get());
    },
  });

  const move = usePanGesture({
    enabled: zoomed,
    onActivate: () => {
      start.set({ ...start.get(), x: x.get(), y: y.get() });
    },
    onUpdate: (e) => {
      if (e.numberOfPointers > 1) return;
      const from = start.get();
      const limit = limits(scale.get());
      x.set(clamp(from.x + e.translationX, limit.x));
      y.set(clamp(from.y + e.translationY, limit.y));
    },
  });

  const dismiss = usePanGesture({
    enabled: !zoomed,
    maxPointers: 1,
    activeOffsetY: [-AXIS_LOCK, AXIS_LOCK],
    failOffsetX: [-AXIS_LOCK, AXIS_LOCK],
    onUpdate: (e) => {
      dragY.set(e.translationY);
      dismissProgress.set(Math.min(Math.abs(e.translationY) / (DISMISS_DISTANCE * 2.5), 1));
    },
    onDeactivate: (e) => {
      const far = Math.abs(e.translationY) > DISMISS_DISTANCE || Math.abs(e.velocityY) > DISMISS_VELOCITY;
      if (far && !e.canceled) {
        scheduleOnRN(onDismiss);
        return;
      }
      dragY.set(withSpring(0, spring.settle));
      dismissProgress.set(withTiming(0, { duration: duration.base }));
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDistance: TAP_SLOP,
    onActivate: (e) => {
      if (scale.get() > ZOOMED) {
        settle(1, 0, 0);
        return;
      }
      const focalX = e.x - page.width / 2;
      const focalY = e.y - page.height / 2;
      settle(DOUBLE_TAP_SCALE, focalX * (1 - DOUBLE_TAP_SCALE), focalY * (1 - DOUBLE_TAP_SCALE));
    },
  });

  const singleTap = useTapGesture({
    maxDistance: TAP_SLOP,
    onActivate: () => {
      scheduleOnRN(onTap);
    },
  });

  const taps = useExclusiveGestures(doubleTap, singleTap);
  const gesture = useSimultaneousGestures(pinch, move, dismiss, taps);

  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() + dragY.get() },
      { scale: scale.get() * (1 - dismissProgress.get() * 0.25) },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={page} collapsable={false}>
        <Animated.View style={[StyleSheet.absoluteFill, photoStyle]}>
          <Image
            source={{ uri: imageUrl(src) }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            transition={duration.base}
            onLoad={(event) => aspect.set(event.source.width / event.source.height)}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
