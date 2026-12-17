// Sign in with Apple (лише iOS): identity token і authorization code → POST /api/auth/apple.
// Вмикається EXPO_PUBLIC_APPLE_SIGN_IN=1 (і ios.usesAppleSignIn у app.config.ts) — до
// налаштування Apple Developer кнопки немає. Інструкція — docs/mobileApp/IOS-SIGN-IN.md.
import * as AppleAuthentication from "expo-apple-authentication";
import { Platform } from "react-native";

import { appleAuthRequest, type AuthResponse } from "@/lib/auth-api";
import { SignInCancelledError } from "@/lib/google-sign-in";

export const appleSignInEnabled = process.env.EXPO_PUBLIC_APPLE_SIGN_IN === "1";

/** Чи показувати кнопку Apple: iOS, увімкнено в збірці і пристрій підтримує. */
export async function appleSignInAvailable() {
  if (Platform.OS !== "ios" || !appleSignInEnabled) return false;
  return AppleAuthentication.isAvailableAsync().catch(() => false);
}

/** Імʼя Apple дає лише при першому вході — тоді беремо його, якщо екран не передав свого. */
function appleName(fullName: AppleAuthentication.AppleAuthenticationFullName | null) {
  if (!fullName) return "";
  return [fullName.givenName, fullName.familyName].filter(Boolean).join(" ").trim();
}

export async function signInWithApple(options?: {
  name?: string;
}): Promise<AuthResponse & { created: boolean }> {
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ERR_REQUEST_CANCELED") {
      throw new SignInCancelledError();
    }
    throw new Error("Не вдалось увійти через Apple");
  }
  if (!credential.identityToken) throw new Error("Не вдалось увійти через Apple");
  return appleAuthRequest({
    identityToken: credential.identityToken,
    authorizationCode: credential.authorizationCode ?? undefined,
    name: options?.name || appleName(credential.fullName) || undefined,
  });
}
