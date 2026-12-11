// Перше відкриття Огляду за запуск апки: блоки підтягуються знизу один за одним
// (зсув 20 px, крок 60 мс, лише перші 7; на холодному старті — після того, як зник сплеш). Далі — ні: при поверненні на таб, після оновлення
// чи коли зʼявляється новий блок Огляд просто на місці. Дотик не блокується. З Reduce Motion —
// лише fade без зсуву.
import { Children, useEffect, useState, type ReactNode } from "react";
import Animated, { useReducedMotion, withDelay, withSpring, withTiming } from "react-native-reanimated";

import { easing, keepFade } from "@/theme/motion";

const RISE = 20;
const STEP_MS = 60;
const MAX_STAGGERED = 7;
const FADE_MS = 420;
/** Довша за spring.settle: блок помітно «доїжджає», але без відскоку. */
const RISE_SPRING = { duration: 600, dampingRatio: 1 } as const;
/**
 * Холодний старт: Огляд монтується ще під сплешем, і без паузи хвиля відігралась би під ним.
 * Сплеш ховається, щойно готові шрифти й сесія, і тане ~0.3 с.
 */
const COLD_START_DELAY_MS = 350;
const COLD_START_WINDOW_MS = 1500; // Огляд змонтувався так скоро після старту JS — це холодний старт
/** Скільки триває «перший показ»: блоки, що змонтувались пізніше, уже не анімуються. */
const INTRO_WINDOW_MS = 2000;

const appStartedAt = Date.now();

let introPlayed = false;

/** true лише для першого показу Огляду за запуск апки. */
export function useOverviewIntro() {
  const [active, setActive] = useState(() => !introPlayed);
  const [baseDelay] = useState(() => (Date.now() - appStartedAt < COLD_START_WINDOW_MS ? COLD_START_DELAY_MS : 0));
  useEffect(() => {
    introPlayed = true;
    if (!active) return;
    const timer = setTimeout(() => setActive(false), INTRO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [active]);
  return { active, baseDelay };
}

function riseIn(reduceMotion: boolean, index: number, baseDelay: number) {
  const delay = baseDelay + Math.min(index, MAX_STAGGERED) * STEP_MS;
  return () => {
    "worklet";
    return {
      initialValues: { opacity: 0, transform: [{ translateY: reduceMotion ? 0 : RISE }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration: FADE_MS, easing: easing.enter, ...keepFade })),
        transform: [{ translateY: withDelay(delay, withSpring(0, RISE_SPRING)) }],
      },
    };
  };
}

type RiseProps = {
  intro: { active: boolean; baseDelay: number };
  children: ReactNode;
  /** Номер першого блока групи */
  from?: number;
};

/** Кожен непорожній блок — своя хвиля. Ключі блоків стабільні (Children.toArray). */
export function OverviewRise({ intro, children, from = 0 }: RiseProps) {
  const reduceMotion = useReducedMotion();
  return Children.toArray(children).map((child, index) => (
    <Animated.View key={(child as { key?: string }).key ?? index} entering={intro.active ? riseIn(reduceMotion, from + index, intro.baseDelay) : undefined}>
      {child}
    </Animated.View>
  ));
}
