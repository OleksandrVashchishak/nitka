// Налаштування (крок 2.6): хаб і три підрозділи. У вебі підрозділ відкривається на тій самій
// сторінці (`/settings?tab=…`), в апці — екраном стека зі свайпом назад до хабу.
import { Stack } from "expo-router";

import { cabinet } from "@/theme";

// Прямий перехід на підрозділ (напр. «Додайте дату» з Огляду → /settings/profile)
// кладе хаб під ним, щоб «назад» вело туди, як у вебі.
export const unstable_settings = { initialRouteName: "index" };

export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cabinet.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="security" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}
