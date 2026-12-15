import { Stack } from "expo-router";

import { useAuthStore } from "@/lib/auth-store";
import { useWelcomeStore } from "@/lib/welcome-store";
import { cabinet } from "@/theme";

// Expo Router 58 показує лише оголошені екрани.
// Після створення акаунта сесія вже є, а онбординг ще триває (onboarding-store `active`):
// тоді доступна тільки реєстрація, екрани входу прибираються зі стека.
// Вітальний екран — перший, доки на цьому телефоні ще ніхто не входив (welcome-store).
// Перший екран групи при старті без сесії. Коли вітальний уже бачили (guard вимкнено), Expo Router
// бере наступний доступний — вхід.
// `anchor` замість застарілого `initialRouteName`: той у dev кидає console.warn, банер LogBox
// лягає на «Увійти» й ламає всі флоу Maestro (QA-BUGS №14).
export const unstable_settings = { anchor: "welcome" };

export default function AuthLayout() {
  const signedIn = useAuthStore((state) => state.user !== null);
  const welcomeSeen = useWelcomeStore((state) => state.seen);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cabinet.background } }}>
      <Stack.Protected guard={!signedIn && !welcomeSeen}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="confirm-email" />
      </Stack.Protected>
      <Stack.Screen name="register" />
    </Stack>
  );
}
