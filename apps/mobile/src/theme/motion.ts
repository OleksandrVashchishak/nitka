// apps/web/src/styles/ui/_motion.scss 1:1 + пружини для жестів (у вебі немає).
import { Easing } from "react-native-reanimated";

export const duration = {
  fast: 120, // --motion-duration-fast: перемикач, чекбокс
  base: 180, // --motion-duration-base: поява елементів
  slow: 240, // --motion-duration-slow: шторки, контент
  exit: 140, // --motion-duration-exit: закриття завжди швидше
} as const;

export const easing = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  enter: Easing.bezier(0.05, 0.7, 0.1, 1),
  exit: Easing.bezier(0.3, 0, 0.8, 0.15),
} as const;

export const shift = { base: 6, sm: 4 } as const; // --motion-shift / -sm
export const scale = { press: 0.97 } as const; // --motion-scale
export const stagger = { step: 24, max: 8 } as const; // --motion-stagger, до 8 елементів

/** Пружини для шторок і жестів. Підібрані під тривалості вище, перевірити на айфоні. */
export const spring = {
  gentle: { damping: 26, stiffness: 220, mass: 1 },
  snappy: { damping: 30, stiffness: 380, mass: 1 },
} as const;

export const motion = { duration, easing, shift, scale, stagger, spring } as const;
