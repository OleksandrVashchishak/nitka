// Jest: мінімальний мок Reanimated 4. Офіційні mock/setUpTests у цьому оточенні
// падають (`setCSSEventHandler is not available in JSReanimated`). Анімації в
// юніт-тестах не перевіряємо — їх дивимось на пристрої; тут лише те, що
// імпортує код апки. Додавай експорти, коли код почне використовувати нові.
import { View } from "react-native";

type Builder = {
  duration: () => Builder;
  easing: () => Builder;
  delay: () => Builder;
  springify: () => Builder;
  reduceMotion: () => Builder;
};

function builder(): Builder {
  const self: Builder = {
    duration: () => self,
    easing: () => self,
    delay: () => self,
    springify: () => self,
    reduceMotion: () => self,
  };
  return self;
}

export const FadeIn = builder();
export const FadeOut = builder();
export const FadeInUp = builder();
export const FadeOutUp = builder();
export const FadeInDown = builder();
export const FadeOutDown = builder();

export const Easing = {
  bezier: () => (t: number) => t,
  linear: (t: number) => t,
  sin: (t: number) => t,
  inOut: (fn: (t: number) => number) => fn,
};

export const ReduceMotion = { System: "system", Always: "always", Never: "never" } as const;

export function useSharedValue<T>(initial: T) {
  let value = initial;
  return {
    get: () => value,
    set: (next: T) => {
      value = next;
    },
  };
}

export function useAnimatedStyle<T>(factory: () => T) {
  return factory();
}

export function useAnimatedReaction() {
  return undefined;
}

export function useReducedMotion() {
  return false;
}

export function withTiming<T>(value: T) {
  return value;
}

export function withSpring<T>(value: T) {
  return value;
}

export function withSequence<T>(...values: T[]) {
  return values[values.length - 1];
}

export function withRepeat<T>(value: T) {
  return value;
}

export function withDelay<T>(_delay: number, value: T) {
  return value;
}

function createAnimatedComponent<T>(component: T) {
  return component;
}

const Animated = { View, createAnimatedComponent };
export default Animated;
