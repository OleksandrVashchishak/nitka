// Перше відкриття Огляду за запуск апки: блоки легенько підтягуються знизу один за одним
// (зсув 8 px, крок 32 мс, лише перші 7). Далі — ні: при поверненні на таб, після оновлення
// чи коли зʼявляється новий блок Огляд просто на місці. Дотик не блокується. З Reduce Motion —
// лише fade без зсуву.
import { Children, useEffect, useState, type ReactNode } from "react";
import Animated, { useReducedMotion, withDelay, withSpring, withTiming } from "react-native-reanimated";

import { duration, easing, keepFade, spring } from "@/theme/motion";

const RISE = 8;
const STEP_MS = 32;
const MAX_STAGGERED = 7;
/** Скільки триває «перший показ»: блоки, що змонтувались пізніше, уже не анімуються. */
const INTRO_WINDOW_MS = 1200;

let introPlayed = false;

/** true лише для першого показу Огляду за запуск апки. */
export function useOverviewIntro() {
  const [active, setActive] = useState(() => !introPlayed);
  useEffect(() => {
    introPlayed = true;
    if (!active) return;
    const timer = setTimeout(() => setActive(false), INTRO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [active]);
  return active;
}

function riseIn(reduceMotion: boolean, index: number) {
  const delay = Math.min(index, MAX_STAGGERED) * STEP_MS;
  return () => {
    "worklet";
    return {
      initialValues: { opacity: 0, transform: [{ translateY: reduceMotion ? 0 : RISE }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration: duration.slow, easing: easing.enter, ...keepFade })),
        transform: [{ translateY: withDelay(delay, withSpring(0, spring.settle)) }],
      },
    };
  };
}

type RiseProps = { active: boolean; children: ReactNode; /** Номер першого блока групи */ from?: number };

/** Кожен непорожній блок — своя хвиля. Ключі блоків стабільні (Children.toArray). */
export function OverviewRise({ active, children, from = 0 }: RiseProps) {
  const reduceMotion = useReducedMotion();
  return Children.toArray(children).map((child, index) => (
    <Animated.View key={(child as { key?: string }).key ?? index} entering={active ? riseIn(reduceMotion, from + index) : undefined}>
      {child}
    </Animated.View>
  ));
}
