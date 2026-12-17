// Вхід через Google в апці: нативний Google Sign-In дає ID-токен для веб-клієнта
// (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID — той самий, що у вебі), API міняє його на нашу сесію
// (POST /api/auth/google { idToken }). Налаштування Google Cloud — docs/deploy/GOOGLE-AUTH.md.
// iOS — коли задано EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID (docs/mobileApp/IOS-SIGN-IN.md).
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";

import { googleAuthRequest, type AuthResponse } from "@/lib/auth-api";

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || "";
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || "";

/** Користувач закрив вікно вибору акаунта (Google чи Apple) — не помилка. */
export class SignInCancelledError extends Error {
  constructor() {
    super("Вхід скасовано");
    this.name = "SignInCancelledError";
  }
}

/** Чи налаштовано вхід через Google на цій платформі (інакше кнопка показує «скоро»). */
export function googleSignInAvailable() {
  if (!webClientId) return false;
  return Platform.OS === "android" || (Platform.OS === "ios" && Boolean(iosClientId));
}

let configured = false;

function configure() {
  if (configured) return;
  GoogleSignin.configure({
    webClientId,
    ...(iosClientId ? { iosClientId } : {}),
    scopes: ["email", "profile"],
  });
  configured = true;
}

/**
 * Відкриває вибір Google-акаунта і повертає відповідь API (сесію ще не зберігає:
 * екран спершу вирішує, чи вмикати онбординг для нового акаунта).
 */
export async function signInWithGoogle(options?: {
  name?: string;
}): Promise<AuthResponse & { created: boolean }> {
  if (!googleSignInAvailable()) {
    throw new Error("Вхід через Google ще не налаштовано");
  }
  configure();
  let idToken: string | null;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Щоразу показуємо вибір акаунта, а не тихо беремо попередній.
    await GoogleSignin.signOut().catch(() => undefined);
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) throw new SignInCancelledError();
    idToken = response.data.idToken;
  } catch (err) {
    if (err instanceof SignInCancelledError) throw err;
    if (isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) throw new SignInCancelledError();
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error("На пристрої немає Google Play Services");
      }
      if (err.code === statusCodes.IN_PROGRESS) throw new SignInCancelledError();
    }
    throw new Error("Не вдалось увійти через Google");
  }
  if (!idToken) throw new Error("Не вдалось увійти через Google");
  return googleAuthRequest({ idToken, name: options?.name });
}

/** Вихід з акаунта апки — забути й Google-акаунт, щоб наступного разу був вибір. */
export function signOutFromGoogle() {
  if (!configured) return;
  void GoogleSignin.signOut().catch(() => undefined);
}
