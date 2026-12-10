// Стан «спитати про відгук» на телефоні: рахує дні в апці (кожне відкриття Огляду чи повернення
// в апку) і вирішує, чи показати картку сьогодні. Правила — feedback-prompt.ts.
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { getItem, setItem } from "@/lib/storage";

import {
  completePrompt,
  dismissPrompt,
  parsePromptState,
  promptForToday,
  readyPromptState,
  recordVisit,
  todayKey,
  type FeedbackPromptState,
} from "@/lib/feedback-prompt";

const STORAGE_KEY = "fata.feedback-prompt";

// Відкриті Огляди, яким треба перечитати стан після тестового перемикача.
const listeners = new Set<() => void>();

/** Лише для тестової збірки: показати картку відгуку на Огляді вже сьогодні. */
export async function forceFeedbackPrompt() {
  await setItem(STORAGE_KEY, JSON.stringify(readyPromptState(todayKey())));
  listeners.forEach((reload) => reload());
}

export function useFeedbackPrompt() {
  const [visible, setVisible] = useState(false);
  const state = useRef<FeedbackPromptState | null>(null);

  const save = useCallback((next: FeedbackPromptState) => {
    state.current = next;
    void setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const check = useCallback(async (fromStorage = false) => {
    const today = todayKey();
    const cached = fromStorage ? null : state.current;
    const stored = cached ?? parsePromptState(await getItem(STORAGE_KEY), today);
    const result = promptForToday(recordVisit(stored, today), today);
    if (result.state !== state.current) save(result.state);
    setVisible(result.visible);
  }, [save]);

  useEffect(() => {
    void check();
    // Апка може днями жити у фоні з відкритим Оглядом: повернення в неї — теж новий день.
    const subscription = AppState.addEventListener("change", (status) => {
      if (status === "active") void check();
    });
    const reload = () => void check(true);
    listeners.add(reload);
    return () => {
      subscription.remove();
      listeners.delete(reload);
    };
  }, [check]);

  /** Хрестик: до кінця дня не показуємо, наступного разу — за правилами. */
  function dismiss() {
    if (state.current) save(dismissPrompt(state.current, todayKey()));
    setVisible(false);
  }

  /** Оцінку надіслано: більше не питаємо (картка сама вирішує, коли сховатись). */
  function complete() {
    if (state.current) save(completePrompt(state.current));
  }

  return { visible, dismiss, complete, hide: () => setVisible(false) };
}
