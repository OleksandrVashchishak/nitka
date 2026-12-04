// apps/web/src/styles/ui/_motion.scss 1:1 + пружини для жестів (у вебі немає).
import { Easing } from "react-native-reanimated";

export const duration = {
  fast: 120, // --motion-duration-fast: перемикач, чекбокс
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

/** Пружини для шторок і жестів. Підібрані під тривалості вище, перевірити на айфоні. */
export const spring = {
  gentle: { damping: 26, stiffness: 220, mass: 1 },
  snappy: { damping: 30, stiffness: 380, mass: 1 },
} as const;

export const motion = { duration, easing, shift, scale, opacity, stagger, spring } as const;
