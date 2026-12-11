import { Stack } from "expo-router";

import { useAuthStore } from "@/lib/auth-store";
import { cabinet } from "@/theme";

// Expo Router 58 показує лише оголошені екрани.
// Після створення акаунта сесія вже є, а онбординг ще триває (onboarding-store `active`):
// тоді доступна тільки реєстрація, екрани входу прибираються зі стека.
export default function AuthLayout() {
  const signedIn = useAuthStore((state) => state.user !== null);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cabinet.background } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="confirm-email" />
      </Stack.Protected>
      <Stack.Screen name="register" />
    </Stack>
  );
}
