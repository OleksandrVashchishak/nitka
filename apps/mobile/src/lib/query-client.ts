// TanStack Query для апки (крок 1.2). Повернення з фону = «фокус»: активні
// запити оновлюються самі (партнер міг щось змінити). При виході кеш чиститься.
import { focusManager, QueryClient } from "@tanstack/react-query";
import { AppState, type AppStateStatus } from "react-native";

import { useAuthStore } from "@/lib/auth-store";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

/** Підписки рівня апки. Повертає функцію відписки (для useEffect). */
export function setupQueryLifecycle() {
  const onAppState = (status: AppStateStatus) => focusManager.setFocused(status === "active");
  const appState = AppState.addEventListener("change", onAppState);

  const unsubscribeAuth = useAuthStore.subscribe((state, prev) => {
    if (prev.user && !state.user) queryClient.clear();
  });

  return () => {
    appState.remove();
    unsubscribeAuth();
  };
}
