// Мобільна сесія з контрактом apps/web/src/lib/auth-store.ts (крок 1.2).
// Перекриває веб-версію для `@/lib/auth-store` (DECISIONS.md №7): у вебі сесія
// живе в localStorage, тут — у expo-secure-store (ключі окремо, бо в SecureStore
// обмеження на розмір одного значення).
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

import {
  loginRequest,
  logoutRequest,
  meRequest,
  refreshRequest,
  registerRequest,
  type AuthResponse,
  type AuthUser,
} from "@/lib/auth-api";
import { signInWithApple } from "@/lib/apple-sign-in";
import { signInWithGoogle, signOutFromGoogle } from "@/lib/google-sign-in";
import { toast } from "@/lib/toast";

const KEYS = {
  access: "fata.auth.access",
  refresh: "fata.auth.refresh",
  user: "fata.auth.user",
} as const;

type Session = {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
};

type AuthState = Session & {
  /** Сесію прочитано зі сховища й перевірено (splash можна ховати). */
  hydrated: boolean;
  setSession: (session: Session) => void;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    input: { email: string; password: string; name: string; role: "COUPLE" },
    options?: { silent?: boolean },
  ) => Promise<void>;
  /**
   * Вхід / реєстрація через Google чи Apple. `beforeSession(created)` викликається до
   * збереження сесії — щоб новий акаунт одразу потрапив в онбординг, а не в кабінет
   * (root-guard). SignInCancelledError — користувач закрив вікно входу.
   */
  loginWithSocial: (
    provider: SocialProvider,
    options?: {
      name?: string;
      silent?: boolean;
      beforeSession?: (created: boolean) => void;
    },
  ) => Promise<{ created: boolean }>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
};

export type SocialProvider = "google" | "apple";

const EMPTY: Session = { user: null, accessToken: null, refreshToken: null };

async function writeValue(key: string, value: string | null) {
  try {
    if (value === null) await SecureStore.deleteItemAsync(key);
    else await SecureStore.setItemAsync(key, value);
  } catch {
    /* сховище недоступне — сесія житиме до перезапуску */
  }
}

async function persist(session: Session) {
  await Promise.all([
    writeValue(KEYS.access, session.accessToken),
    writeValue(KEYS.refresh, session.refreshToken),
    writeValue(KEYS.user, session.user ? JSON.stringify(session.user) : null),
  ]);
}

async function readSession(): Promise<Session> {
  try {
    const [accessToken, refreshToken, rawUser] = await Promise.all([
      SecureStore.getItemAsync(KEYS.access),
      SecureStore.getItemAsync(KEYS.refresh),
      SecureStore.getItemAsync(KEYS.user),
    ]);
    return {
      accessToken,
      refreshToken,
      user: rawUser ? (JSON.parse(rawUser) as AuthUser) : null,
    };
  } catch {
    return EMPTY;
  }
}

// Помилка самого fetch (немає мережі, сервер недоступний), а не відповідь сервера з помилкою.
// Старий fetch RN кидав TypeError("Network request failed"); у RN 0.88 нативний fetch кидає
// звичайний Error("fetch failed: java.net.ConnectException…"). Відповіді сервера веб-шари
// перетворюють на Error з текстом від API — такі тексти з цих префіксів не починаються.
const NETWORK_ERROR_MESSAGE = /^(fetch failed|network request failed)/i;

export const RESTORE_WAIT_MS = 4000;

export function isNetworkError(err: unknown) {
  return err instanceof TypeError || (err instanceof Error && NETWORK_ERROR_MESSAGE.test(err.message));
}

function fromResponse(data: AuthResponse): Session {
  return { user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken };
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  ...EMPTY,
  hydrated: false,

  setSession: (session) => {
    set(session);
    void persist(session);
  },

  hydrate: async () => {
    set(await readSession());
    // Сплеш не чекає на мережу довше за RESTORE_WAIT_MS: у fetch на Android немає таймауту,
    // і при мережі без відповіді апка висіла б на сплеші (QA-BUGS №30). Далі — зі збереженою
    // сесією; перевірка доходить у фоні й за відмови сервера все одно виходить з акаунта.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, RESTORE_WAIT_MS);
    });
    await Promise.race([get().restoreSession(), timeout]);
    clearTimeout(timer);
    set({ hydrated: true });
  },

  login: async (email, password) => {
    const data = await loginRequest({ email, password });
    get().setSession(fromResponse(data));
    toast.success(data.user.name ? `Вітаємо знову, ${data.user.name}` : "Вітаємо знову");
  },

  register: async (input, options) => {
    const data = await registerRequest(input);
    get().setSession(fromResponse(data));
    if (!options?.silent) toast.success("Акаунт створено");
    if (data.verificationRequired) {
      toast.info("Підтвердь email", `Ми надіслали лист на ${data.user.email}`);
    }
  },

  loginWithSocial: async (provider, options) => {
    const signIn = provider === "apple" ? signInWithApple : signInWithGoogle;
    const data = await signIn({ name: options?.name });
    options?.beforeSession?.(data.created);
    get().setSession(fromResponse(data));
    if (!options?.silent) {
      if (data.created) toast.success("Акаунт створено");
      else toast.success(data.user.name ? `Вітаємо знову, ${data.user.name}` : "Вітаємо знову");
    }
    return { created: data.created };
  },

  logout: async () => {
    signOutFromGoogle();
    const token = get().accessToken;
    try {
      if (token) await logoutRequest(token);
    } catch {
      /* вихід локально відбувається завжди */
    } finally {
      get().setSession(EMPTY);
      toast.info("Ви вийшли з акаунта");
    }
  },

  // На відміну від вебу: без мережі (isNetworkError) сесію не стираємо —
  // апку часто відкривають офлайн. Стираємо тільки при відмові сервера.
  restoreSession: async () => {
    const { accessToken, refreshToken } = get();
    if (!accessToken && !refreshToken) return;

    try {
      if (accessToken) {
        const user = await meRequest(accessToken);
        get().setSession({ user, accessToken, refreshToken });
        return;
      }
    } catch (err) {
      if (isNetworkError(err)) return;
    }

    if (!refreshToken) {
      get().setSession(EMPTY);
      return;
    }

    try {
      get().setSession(fromResponse(await refreshRequest(refreshToken)));
    } catch (err) {
      if (!isNetworkError(err)) get().setSession(EMPTY);
    }
  },
}));
