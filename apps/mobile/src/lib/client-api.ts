// Мобільна реалізація `@/lib/client-api` з тим самим контрактом, що й
// apps/web/src/lib/client-api.ts: веб-шари (`guests-api.ts`…) імпортують її
// замість веб-версії (див. metro.config.js). Токени, рефреш при 401 і вихід
// з'являються на кроці 1.2.
import { toast } from "@/lib/toast";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:3001";

type ApiErrorBody = {
  message?: string | string[];
};

export type ApiFetchOptions = RequestInit & {
  /** Не показувати toast при помилці */
  silent?: boolean;
  /** Toast після успішної відповіді */
  successToast?: string;
};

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

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { silent, successToast, ...init } = options;
  const headers = new Headers(init.headers);
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (!headers.has("Content-Type") && init.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  const method = (init.method ?? "GET").toUpperCase();
  const isMutation = !["GET", "HEAD"].includes(method);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    const message = "Немає звʼязку з сервером";
    if (!silent && isMutation) toast.error(message);
    throw new Error(message);
  }

  const raw = await res.text();

  if (!res.ok) {
    const message = parseError(raw);
    if (res.status === 401 && silent) return null as T;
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
