/**
 * Шлях сторінки для аналітики: без query і hash, токени з посилань-запрошень
 * (`/partner-invite/<token>` тощо) замінено на `:id`. Те саме робить Umami
 * (`analytics-script.tsx`, BEFORE_SEND) — правити разом.
 */
const TOKEN_PATH =
  /^\/(partner-invite|day-plan\/invite|day-plan\/shared|reset-password|inspiration)\/[^/?#]+/;

export function analyticsPath(path: string): string {
  const clean = path.split(/[?#]/)[0] || "/";
  return clean.replace(TOKEN_PATH, "/$1/:id");
}

/** Адмінку не рахуємо. */
export function isAnalyticsExcluded(path: string): boolean {
  return /^\/admin(\/|$)/.test(path);
}

/** Параметри query, що несуть секрети чи особисті дані (`/reset-password?token=…`, `?email=…`). */
const SECRET_PARAMS = ["token", "email", "code"];

/**
 * Чи можна завантажувати Google Analytics на цій адресі. Тег Google при завантаженні сам
 * шле перегляд із повним URL (ні `set`, ні `config` його не змінюють), тож на сторінках із
 * токеном у шляху, секретом у query чи в адмінці GA не вантажимо, доки людина не перейде далі.
 */
export function canLoadAnalytics(path: string, search: string): boolean {
  if (isAnalyticsExcluded(path) || analyticsPath(path) !== path) return false;
  const params = new URLSearchParams(search);
  return !SECRET_PARAMS.some((key) => params.has(key));
}
