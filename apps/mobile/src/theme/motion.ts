// apps/web/src/styles/ui/_motion.scss 1:1 + пружини для жестів (у вебі немає).
import {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  ReduceMotion,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";

export const duration = {
  fast: 120, // --motion-duration-fast: перемикач, чекбокс
  pressIn: 90, // відгук під пальцем: швидше за все інше, щоб дотик відчувався одразу
  base: 180, // --motion-duration-base: поява елементів
  slow: 240, // --motion-duration-slow: шторки, контент
  exit: 140, // --motion-duration-exit: закриття завжди швидше
  // Поза _motion.scss, але є у вебі як окремі значення:
  progress: 900, // use-animated-progress.ts + .cabinet-side-progress-bar span (0.9s)
  crossfade: 800, // .cabinet-photo__slide: зміна фото натхнення (0.8s ease)
} as const;

export const easing = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  enter: Easing.bezier(0.05, 0.7, 0.1, 1),
  exit: Easing.bezier(0.3, 0, 0.8, 0.15),
  progress: Easing.bezier(0.22, 1, 0.36, 1), // .cabinet-side-progress-bar span
  ease: Easing.bezier(0.25, 0.1, 0.25, 1), // CSS `ease`: .cabinet-photo__slide
} as const;

export const shift = { base: 6, sm: 4 } as const; // --motion-shift / -sm
export const scale = { press: 0.97 } as const; // --motion-scale
/** Затемнення натиснутого (замість hover вебу): іконки, посилання, таби. */
export const opacity = { press: 0.7, card: 0.85 } as const; // card — разом зі scale.press
export const stagger = { step: 24, max: 8 } as const; // --motion-stagger, до 8 елементів

/**
 * Пружини для всього, що рухається чи масштабується (прозорість і колір лишаються на
 * withTiming). Пружину можна перервати на півдорозі: вона підхоплює швидкість, тож рух
 * не смикається. Задаємо тривалістю й загасанням (dampingRatio 1 — без відскоку).
 */
export const spring = {
  /** Натискання й відпускання: scale кнопок, карток, опцій; поворот шеврона */
  press: { duration: 260, dampingRatio: 1 },
  /** Доїхати на місце: свайп назад, зум, перетягування, кроки візарда */
  settle: { duration: 380, dampingRatio: 1 },
  /** Ледь помітний відскок (~4%): поява галочки й точки, повзунок перемикача */
  pop: { duration: 420, dampingRatio: 0.72 },
} as const;

/**
 * Шторки (@gorhom/bottom-sheet). Бібліотека вважає будь-який конфіг з `duration` кривою
 * (withTiming), тож пружину задаємо фізикою: відгук 0.4 с без відскоку —
 * stiffness = (2π / 0.4)², damping = 4π / 0.4 (mass 1). Пружина підхоплює швидкість свайпу.
 * Закриття кнопкою чи тапом по фону — швидше, кривою виходу (закриття завжди швидше).
 */
export const sheet = {
  spring: { mass: 1, stiffness: 247, damping: 31.4, overshootClamping: true },
  exit: { duration: duration.slow, easing: easing.exit },
} as const;

export const motion = { duration, easing, shift, scale, opacity, stagger, spring, sheet } as const;

// Reduce Motion (DESIGN-SYSTEM.md): зсув і scale зникають, fade лишається. Reanimated із
// ReduceMotion.System (типово) вимикає анімацію цілком — тож fade позначаємо Never, а зсув
// і scale прибираємо самі (`useReducedMotion`).

/** Для withTiming прозорості: fade грає й з Reduce Motion. */
export const keepFade = { reduceMotion: ReduceMotion.Never } as const;

/**
 * Поява позначки (галочка, точка радіо): прогрес 0→1 веде і прозорість, і scale.
 * Пружина pop дає легкий відскок; з Reduce Motion — звичайний fade без відскоку.
 */
export function markIn(reduce: boolean, delay = 0) {
  const animation = reduce
    ? withTiming(1, { duration: duration.base, easing: easing.enter, ...keepFade })
    : withSpring(1, spring.pop);
  return withDelay(delay, animation);
}

export type RiseConfig = {
  /** На скільки px нижче стартує блок */
  rise: number;
  /** Затримка між сусідніми блоками, мс */
  step: number;
  /** Скільки перших блоків іде хвилею; решта — разом з останнім */
  max: number;
  fadeMs: number;
  /** Пружина «доїзду» без відскоку */
  springMs: number;
};

/** Рядки списку при першому показі за запуск: під'їжджають по одному. */
export const listRise: RiseConfig = { rise: 16, step: 45, max: 8, fadeMs: 360, springMs: 520 };

/**
 * Поява «підтягуванням» знизу: fade + пружина без відскоку, з затримкою за номером блока.
 * З Reduce Motion — лише fade, без зсуву.
 */
export function riseIn(reduce: boolean, index: number, config: RiseConfig, baseDelay = 0) {
  const delay = baseDelay + Math.min(index, config.max) * config.step;
  const springConfig = { duration: config.springMs, dampingRatio: 1 };
  return () => {
    "worklet";
    return {
      initialValues: { opacity: 0, transform: [{ translateY: reduce ? 0 : config.rise }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration: config.fadeMs, easing: easing.enter, ...keepFade })),
        transform: [{ translateY: withDelay(delay, withSpring(0, springConfig)) }],
      },
    };
  };
}

/** Зникнення позначки: швидкий fade (закриття завжди швидше за появу). */
export function markOut() {
  return withTiming(0, { duration: duration.fast, ...keepFade });
}

/** Поява знизу (стагер списків): з Reduce Motion — тільки fade, без зсуву й затримки. */
export function enterDown(reduce: boolean, ms: number = duration.base, delay = 0) {
  if (reduce) return FadeIn.duration(ms).easing(easing.enter).reduceMotion(ReduceMotion.Never);
  return FadeInDown.duration(ms).easing(easing.enter).delay(delay);
}

/** Поява згори (тост): з Reduce Motion — тільки fade. */
export function enterFromTop(reduce: boolean, ms: number = duration.slow) {
  if (reduce) return FadeIn.duration(ms).easing(easing.enter).reduceMotion(ReduceMotion.Never);
  return FadeInUp.duration(ms).easing(easing.enter);
}

/** Зникнення вгору (тост): з Reduce Motion — тільки fade. */
export function exitToTop(reduce: boolean, ms: number = duration.exit) {
  if (reduce) return FadeOut.duration(ms).easing(easing.exit).reduceMotion(ReduceMotion.Never);
  return FadeOutUp.duration(ms).easing(easing.exit);
}

/** Поява й зникнення без зсуву: fade однаковий з Reduce Motion і без. */
export function enterFade(ms: number = duration.base) {
  return FadeIn.duration(ms).easing(easing.enter).reduceMotion(ReduceMotion.Never);
}
export function exitFade(ms: number = duration.exit) {
  return FadeOut.duration(ms).easing(easing.exit).reduceMotion(ReduceMotion.Never);
}
