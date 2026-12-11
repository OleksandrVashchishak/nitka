// Важкий вміст (WebView, полотно Skia) монтуємо після того, як екран доїхав: інакше він
// рендериться під час нативного переходу, і свайп/поява екрана підгальмовує.
// Стек кабінету (app/(cabinet)/_layout.tsx) позначає ключі екранів, що вже доїхали
// (`markTransitionDone`); вміст, змонтований пізніше на тому ж екрані, з'являється одразу.
import { useRoute } from "expo-router";
import { useEffect, useState, useSyncExternalStore } from "react";

/** Запас, якщо подія не прийде (екран поза стеком, перехід без анімації). */
const FALLBACK_MS = 550;

const doneKeys = new Set<string>();
const listeners = new Set<() => void>();

export function markTransitionDone(routeKey: string) {
  if (doneKeys.has(routeKey)) return;
  doneKeys.add(routeKey);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTransitionDone() {
  const { key } = useRoute();
  const done = useSyncExternalStore(subscribe, () => doneKeys.has(key));
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setTimedOut(true), FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [done]);

  return done || timedOut;
}
