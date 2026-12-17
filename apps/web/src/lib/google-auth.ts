"use client";

// Вхід через Google: popup Google Identity Services (code flow).
// Код міняє на токени API (POST /api/auth/google), секрет лишається на сервері.

const GIS_SRC = "https://accounts.google.com/gsi/client";

type CodeResponse = { code?: string; error?: string; error_description?: string };
type CodeClient = { requestCode: () => void };
type GoogleOauth2 = {
  initCodeClient: (config: {
    client_id: string;
    scope: string;
    ux_mode: "popup";
    callback: (response: CodeResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => CodeClient;
};

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOauth2 } };
  }
}

/** Користувач закрив вікно Google — не помилка, тост не показуємо. */
export class GoogleCancelledError extends Error {
  constructor() {
    super("Вхід через Google скасовано");
    this.name = "GoogleCancelledError";
  }
}

export function googleClientId() {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";
}

let scriptPromise: Promise<GoogleOauth2> | null = null;

function loadGis(): Promise<GoogleOauth2> {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve(window.google.accounts.oauth2);
  }
  scriptPromise ??= new Promise<GoogleOauth2>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      const oauth2 = window.google?.accounts?.oauth2;
      if (oauth2) resolve(oauth2);
      else reject(new Error("Не вдалось завантажити вхід через Google"));
    };
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Не вдалось завантажити вхід через Google"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Підвантажити скрипт заздалегідь, щоб popup відкрився одразу по кліку. */
export function preloadGoogle() {
  if (typeof window === "undefined" || !googleClientId()) return;
  void loadGis().catch(() => undefined);
}

/** Відкриває popup Google і повертає одноразовий code. */
export async function requestGoogleCode(): Promise<string> {
  const clientId = googleClientId();
  if (!clientId) {
    throw new Error("Вхід через Google ще не налаштовано");
  }
  const oauth2 = await loadGis();
  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initCodeClient({
      client_id: clientId,
      scope: "openid email profile",
      ux_mode: "popup",
      callback: (response) => {
        if (response.code) resolve(response.code);
        else if (response.error === "access_denied") reject(new GoogleCancelledError());
        else reject(new Error(response.error_description || "Не вдалось увійти через Google"));
      },
      error_callback: (error) => {
        if (error.type === "popup_closed") reject(new GoogleCancelledError());
        else if (error.type === "popup_failed_to_open") {
          reject(new Error("Браузер заблокував вікно Google. Дозвольте спливаючі вікна"));
        } else reject(new Error("Не вдалось увійти через Google"));
      },
    });
    client.requestCode();
  });
}
