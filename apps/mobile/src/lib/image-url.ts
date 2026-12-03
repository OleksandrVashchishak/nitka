// Адреса фото з даних кабінету. Стартові фото — шляхи сайту (`/landing/…`), а локальні
// завантаження дев-API мають `localhost`, якого емулятор не бачить, — беремо хост API.
import { siteUrl } from "@/lib/site-url";

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:3001").replace(/\/$/, "");
const LOCALHOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/;

export function imageUrl(src: string) {
  if (src.startsWith("/")) return siteUrl(src);
  return src.replace(LOCALHOST, API_URL);
}
