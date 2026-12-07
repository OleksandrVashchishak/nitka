// Довгий список без віртуалізації (рядки всередині ScrollView з картками) монтуємо порціями:
// перші `initial` — одразу, далі по `step` за кадр. Інакше 500 гостей монтуються одним кадром
// і екран завмирає на секунди (крок 3.2: візард розсадки з 536 гостями — 2,4 с у dev).
import { useEffect, useState } from "react";

export const PROGRESSIVE_INITIAL = 24;
export const PROGRESSIVE_STEP = 24;

/** Скільки перших елементів показувати зараз; росте до `total` кадр за кадром. */
export function useProgressiveCount(total: number, initial = PROGRESSIVE_INITIAL, step = PROGRESSIVE_STEP) {
  const [count, setCount] = useState(() => Math.min(total, initial));
  const shown = Math.min(count, total);

  useEffect(() => {
    if (shown >= total) return;
    const frame = requestAnimationFrame(() => setCount((prev) => Math.min(total, Math.max(prev, initial) + step)));
    return () => cancelAnimationFrame(frame);
  }, [shown, total, initial, step]);

  return shown;
}
