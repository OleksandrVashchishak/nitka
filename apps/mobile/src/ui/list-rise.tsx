// Рядок списку, що «підтягується» при першому показі (riseIn), — для FlashList.
// Не layout-анімація `entering`: FlashList розставляє рядки в кілька проходів, і рядок,
// чия поява ще чекала своєї затримки, лишався на старій позиції під сусідом (QA-BUGS №28,
// release на Android). Тут звичайний анімований стиль, а після доїзду стиль знімаємо,
// щоб межі для TalkBack і тестів збігались із тим, що на екрані (як у №15).
import { useEffect, useRef, useState, type ReactNode } from "react";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { easing, keepFade, type RiseConfig } from "@/theme/motion";

type Props = {
  /** Чи анімувати появу. Береться лише при монтуванні рядка. */
  animate: boolean;
  reduceMotion: boolean;
  index: number;
  config: RiseConfig;
  children: ReactNode;
};

export function ListRise({ animate, reduceMotion, index, config, children }: Props) {
  // Стиль знімаємо, коли доїхали обидва (прозорість і зсув), — інакше рядок смикнеться.
  const [left, setLeft] = useState(animate ? 2 : 0);
  const settle = () => setLeft((n) => n - 1);
  const start = useRef({ animate, reduceMotion, index });
  const opacity = useSharedValue(animate ? 0 : 1);
  const shift = useSharedValue(animate && !reduceMotion ? config.rise : 0);

  useEffect(() => {
    const first = start.current;
    if (!first.animate) return;
    const delay = Math.min(first.index, config.max) * config.step;
    shift.value = withDelay(
      delay,
      withSpring(0, { duration: config.springMs, dampingRatio: 1 }, (finished) => {
        if (finished) scheduleOnRN(settle);
      }),
    );
    opacity.value = withDelay(
      delay,
      withTiming(1, { duration: config.fadeMs, easing: easing.enter, ...keepFade }, (finished) => {
        if (finished) scheduleOnRN(settle);
      }),
    );
  }, [config, opacity, shift]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: shift.value }] }));
  return <Animated.View style={left > 0 ? style : undefined}>{children}</Animated.View>;
}
