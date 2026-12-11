"use client";

import { useEffect, useState } from "react";

/** = --motion-duration-exit у ui/_motion.scss */
export const MOTION_EXIT_MS = 140;

/**
 * Тримає елемент змонтованим на час анімації закриття.
 * `mounted` — рендерити чи ні, `closing` — повісити клас `is-closing`
 * (стилі `.is-closing` у ui/_motion.scss: fade + легкий scale, 140 мс).
 */
export function usePresence(open: boolean, exitMs = MOTION_EXIT_MS) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setMounted(false);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [open, mounted, exitMs]);

  return { mounted: open || mounted, closing: !open && mounted };
}
