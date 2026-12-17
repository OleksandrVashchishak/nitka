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
