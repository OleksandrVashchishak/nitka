// TanStack Query для апки (крок 1.2). Повернення з фону = «фокус»: активні
// запити оновлюються самі (партнер міг щось змінити). При виході кеш чиститься.
// Крок 4.8: кеш живе й на диску (файл у документах апки), тож без мережі екрани
// показують останні дані; див. також `connection.ts`.
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { focusManager, QueryClient } from "@tanstack/react-query";
import type { PersistQueryClientOptions } from "@tanstack/react-query-persist-client";
import Constants from "expo-constants";
import { File, Paths } from "expo-file-system";
import { AppState, type AppStateStatus } from "react-native";

import { useAuthStore } from "@/lib/auth-store";

/** Скільки живе кеш на диску (і в памʼяті — інакше Query викине неактивні запити раніше). */
const CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const CACHE_KEY = "fata-query-cache";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      gcTime: CACHE_MAX_AGE,
    },
    mutations: {
      // Без звʼязку зміна не чекає мережі мовчки, а одразу падає з тостом «Немає звʼязку з сервером».
      networkMode: "always",
    },
  },
});

/** Сховище для persister: ключ → файл JSON. Помилки диска не повинні ламати апку. */
const fileStorage = {
  async getItem(key: string) {
    try {
      const file = new File(Paths.document, `${key}.json`);
      return file.exists ? await file.text() : null;
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string) {
    try {
      const file = new File(Paths.document, `${key}.json`);
      if (!file.exists) file.create();
      file.write(value);
    } catch {
      /* не критично */
    }
  },
  async removeItem(key: string) {
    try {
      const file = new File(Paths.document, `${key}.json`);
      if (file.exists) file.delete();
    } catch {
      /* не критично */
    }
  },
};

const persister = createAsyncStoragePersister({ storage: fileStorage, key: CACHE_KEY });

export const persistOptions: Omit<PersistQueryClientOptions, "queryClient"> = {
  persister,
  maxAge: CACHE_MAX_AGE,
  // Нова версія апки може чекати інших даних — старий кеш тоді не відновлюємо.
  buster: Constants.expoConfig?.version ?? "",
};

/** Підписки рівня апки. Повертає функцію відписки (для useEffect). */
export function setupQueryLifecycle() {
  const onAppState = (status: AppStateStatus) => focusManager.setFocused(status === "active");
  const appState = AppState.addEventListener("change", onAppState);

  const unsubscribeAuth = useAuthStore.subscribe((state, prev) => {
    if (prev.user && !state.user) {
      queryClient.clear();
      void persister.removeClient();
    }
  });

  return () => {
    appState.remove();
    unsubscribeAuth();
  };
}
