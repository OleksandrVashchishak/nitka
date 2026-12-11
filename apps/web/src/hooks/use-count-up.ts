"use client";

import { useEffect, useRef, useState } from "react";

const COUNT_UP_MS = 600;

/** easeOutExpo — швидко набирає, м'яко «докручує» останні цифри */
function easeOutExpo(t: number) {
  return t >= 1 ? 1 : 1 - 2 ** (-10 * t);
}

/**
 * Число «докручується» до значення: з нуля при першій появі, з попереднього —
 * при зміні. Форматування — на боці виклику; у CSS для числа потрібен
 * `font-variant-numeric: tabular-nums`, щоб цифри не стрибали.
 * Reduced motion — одразу кінцеве значення.
 */
export function useCountUp(value: number, durationMs = COUNT_UP_MS) {
  const [display, setDisplay] = useState(0);
  // Те, що зараз реально на екрані: звідси стартує наступна анімація.
  // (Не «попереднє value»: StrictMode у dev перезапускає ефект, і тоді
  // анімація стартувала б одразу з кінцевого значення.)
  const shownRef = useRef(0);

  useEffect(() => {
    const from = shownRef.current;
    const show = (n: number) => {
      shownRef.current = n;
      setDisplay(n);
    };
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || from === value || !Number.isFinite(value)) {
      show(value);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      show(from + (value - from) * easeOutExpo(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return display;
}
