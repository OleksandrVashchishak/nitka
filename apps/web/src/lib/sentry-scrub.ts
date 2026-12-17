/**
 * Прибрати з адрес у звітах Sentry токени запрошень і скидання пароля.
 * Спільне для вебу й мобілки (без DOM і next/*).
 */
const TOKEN_PATH =
  /\/(partner-invite|day-plan\/invite|day-plan\/shared|reset-password|inspiration|invite)\/[^/?#\s]+/g;
const SECRET_QUERY = /([?&](?:token|code|key|secret|password)=)[^&#\s]+/gi;

export function scrubUrl(url: string): string {
  return url.replace(TOKEN_PATH, "/$1/:id").replace(SECRET_QUERY, "$1:redacted");
}

type ScrubbableEvent = {
  request?: { url?: string; query_string?: unknown; cookies?: unknown; headers?: Record<string, string> };
  breadcrumbs?: { data?: Record<string, unknown> }[];
  transaction?: string;
};

/** beforeSend для Sentry.init: URL без токенів, без cookie й заголовків авторизації. */
export function scrubSentryEvent<T extends ScrubbableEvent>(event: T): T {
  if (event.request) {
    if (event.request.url) event.request.url = scrubUrl(event.request.url);
    delete event.request.query_string;
    delete event.request.cookies;
    if (event.request.headers) {
      delete event.request.headers.authorization;
      delete event.request.headers.Authorization;
      delete event.request.headers.cookie;
      delete event.request.headers.Cookie;
    }
  }
  if (event.transaction) event.transaction = scrubUrl(event.transaction);
  for (const b of event.breadcrumbs ?? []) {
    for (const k of ["url", "from", "to"] as const) {
      const v = b.data?.[k];
      if (typeof v === "string" && b.data) b.data[k] = scrubUrl(v);
    }
  }
  return event;
}
