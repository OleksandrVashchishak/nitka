// Перше відкриття Огляду за запуск апки: блоки підтягуються знизу один за одним
// (зсув 20 px, крок 60 мс, лише перші 7; на холодному старті — після того, як зник сплеш). Далі — ні: при поверненні на таб, після оновлення
// чи коли зʼявляється новий блок Огляд просто на місці. Дотик не блокується. З Reduce Motion —
// лише fade без зсуву.
import { Children, useEffect, useState, type ReactNode } from "react";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { riseIn, type RiseConfig } from "@/theme/motion";

const OVERVIEW_RISE: RiseConfig = { rise: 20, step: 60, max: 7, fadeMs: 420, springMs: 600 };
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
    <Animated.View key={(child as { key?: string }).key ?? index} entering={intro.active ? riseIn(reduceMotion, from + index, OVERVIEW_RISE, intro.baseDelay) : undefined}>
      {child}
    </Animated.View>
  ));
}
