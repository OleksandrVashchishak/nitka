// Адреса сайту для посилань і картинок, що живуть у вебі (public/): запрошення партнера,
// стартові фото дошки натхнення. Значення — EXPO_PUBLIC_SITE_URL (.env, eas.json).
const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? "https://fata.studio").replace(/\/$/, "");

/** Повна адреса шляху сайту: `/invite/…` → `https://fata.studio/invite/…`. */
export function siteUrl(path = "") {
  return `${SITE_URL}${path}`;
}
