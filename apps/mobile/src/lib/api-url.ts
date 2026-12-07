// Адреса API — EXPO_PUBLIC_API_URL (.env, eas.json); без неї — хост Mac з емулятора Android.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:3001";
