// Звʼязок із сервером (крок 4.8): банер «Немає зʼєднання» і `onlineManager` TanStack Query.
// Без нативного модуля мережі: офлайн — коли запит до API не дійшов до сервера (`apiFetch`),
// онлайн — коли прийшла будь-яка відповідь. Поки офлайн, сервер пробуємо раз на PROBE_MS
// і щойно апка повертається з фону. Офлайн Query ставить запити на паузу (дані з кешу лишаються
// на екрані замість помилки), а з поверненням звʼязку сам їх оновлює.
import { onlineManager } from "@tanstack/react-query";
import { AppState } from "react-native";

import { API_URL } from "@/lib/api-url";

const PROBE_MS = 5_000;

let probeTimer: ReturnType<typeof setInterval> | null = null;

function stopProbe() {
  if (probeTimer) clearInterval(probeTimer);
  probeTimer = null;
}

async function probe() {
  try {
    await fetch(API_URL, { method: "HEAD" });
    markOnline();
  } catch {
    /* ще офлайн */
  }
}

/** Сервер відповів (будь-яким статусом). */
export function markOnline() {
  stopProbe();
  if (!onlineManager.isOnline()) onlineManager.setOnline(true);
}

/** Запит до API не дійшов до сервера. */
export function markOffline() {
  if (onlineManager.isOnline()) onlineManager.setOnline(false);
  probeTimer ??= setInterval(() => void probe(), PROBE_MS);
}

/** Підписки рівня апки (для useEffect у кореневому layout). */
export function setupConnection() {
  // Типовий слухач Query чекає подій `online` / `offline` браузера — в апці їх немає.
  onlineManager.setEventListener(() => undefined);
  const appState = AppState.addEventListener("change", (status) => {
    if (status === "active" && !onlineManager.isOnline()) void probe();
  });
  return () => {
    appState.remove();
    stopProbe();
  };
}
