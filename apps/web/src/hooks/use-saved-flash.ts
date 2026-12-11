"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Скільки галочка «Збережено» стоїть на кнопці */
const SAVED_FLASH_MS = 1400;

/**
 * Короткий стан «Збережено» для кнопки, що лишається на екрані після збереження
 * (редактор запрошень, налаштування). `flashSaved()` — після успіху;
 * `saved` — у проп `saved` кнопки `<Button>`.
 */
export function useSavedFlash(durationMs = SAVED_FLASH_MS) {
  const [saved, setSaved] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  const flashSaved = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setSaved(true);
    timerRef.current = window.setTimeout(() => setSaved(false), durationMs);
  }, [durationMs]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return [saved, flashSaved] as const;
}
