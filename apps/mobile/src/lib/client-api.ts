// Мобільна реалізація `@/lib/client-api` з контрактом apps/web/src/lib/client-api.ts:
// веб-шари (`guests-api.ts`…) імпортують її замість веб-версії (metro.config.js).
// Bearer-токен, один рефреш при 401, при невдачі — вихід. Тексти помилок як у вебі.
import { refreshRequest } from "@/lib/auth-api";
import { API_URL } from "@/lib/api-url";
import { isNetworkError, useAuthStore } from "@/lib/auth-store";
import { markOffline, markOnline } from "@/lib/connection";
import { toast } from "@/lib/toast";

type ApiErrorBody = {
  message?: string | string[];
};

export type ApiFetchOptions = RequestInit & {
  /** Не показувати toast при помилці */
  silent?: boolean;
  /** Toast після успішної відповіді */
  successToast?: string;
  /** Внутрішній прапорець — не ретраїти 401 повторно */
  _retried?: boolean;
};

const SIGNED_OUT = { user: null, accessToken: null, refreshToken: null };

function parseError(raw: string) {
  if (!raw) return "Щось пішло не так";
  try {
    const body = JSON.parse(raw) as ApiErrorBody;
    if (Array.isArray(body.message)) return body.message.join(", ");
    if (typeof body.message === "string") return body.message;
  } catch {
    /* не JSON */
  }
  return "Щось пішло не так";
}

const OFFLINE_MESSAGE = "Немає звʼязку з сервером";

/** Рефреш: новий токен, «немає мережі» (сесію не чіпаємо) або відмова сервера (сесію вже стерто). */
type RefreshResult = { token: string } | "offline" | null;

// Кілька паралельних запитів з протухлим токеном роблять один рефреш на всіх.
let refreshing: Promise<RefreshResult> | null = null;

async function refreshAccessToken(): Promise<RefreshResult> {
  const { refreshToken, setSession } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const data = await refreshRequest(refreshToken);
    setSession({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
    return { token: data.accessToken };
  } catch (err) {
    // Без мережі сесію не стираємо (як restoreSession у auth-store): запит просто не вдався.
    if (isNetworkError(err)) return "offline";
    setSession(SIGNED_OUT);
    return null;
  }
}

function tryRefreshAccessToken() {
  refreshing ??= refreshAccessToken().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function offlineError(showToast: boolean) {
  if (showToast) toast.error(OFFLINE_MESSAGE);
  return new Error(OFFLINE_MESSAGE);
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { silent, successToast, _retried, ...init } = options;
  const token = useAuthStore.getState().accessToken;
  const headers = new Headers(init.headers);
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (!headers.has("Content-Type") && init.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const method = (init.method ?? "GET").toUpperCase();
  const isMutation = !["GET", "HEAD"].includes(method);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    markOffline();
    throw offlineError(!silent && isMutation);
  }
  markOnline();

  if (res.status === 401 && !_retried && token) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed === "offline") throw offlineError(!silent && isMutation);
    if (refreshed) return apiFetch<T>(path, { ...options, _retried: true });
  }

  const raw = await res.text();

  if (!res.ok) {
    const message = parseError(raw);
    if (res.status === 401) {
      useAuthStore.getState().setSession(SIGNED_OUT);
      // Фонові запити (сповіщення тощо) — не валимо екран
      if (silent) return null as T;
    }
    if (!silent && isMutation) toast.error(message);
    throw new Error(message);
  }

  if (successToast) toast.success(successToast);

  if (res.status === 204 || !raw.trim()) return null as T;

  try {
    return JSON.parse(raw) as T;
  } catch {
    const message = "Некоректна відповідь сервера";
    if (!silent) toast.error(message);
    throw new Error(message);
  }
}
