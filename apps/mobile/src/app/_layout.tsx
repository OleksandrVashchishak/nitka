import {
  Montserrat_400Regular,
  Montserrat_400Regular_Italic,
  Montserrat_500Medium,
  Montserrat_500Medium_Italic,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_700Bold_Italic,
  useFonts,
} from "@expo-google-fonts/montserrat";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { UpdateHint } from "@/components/app/update-hint";
import { useVersionCheck } from "@/hooks/use-version-check";
import { useAuthStore } from "@/lib/auth-store";
import { queryClient, setupQueryLifecycle } from "@/lib/query-client";
import { UpdateRequiredScreen } from "@/screens/update/update-required-screen";
import { cabinet } from "@/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Тільки накреслення з theme/typography.ts → families.
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular,
    Montserrat_400Regular_Italic,
    Montserrat_500Medium,
    Montserrat_500Medium_Italic,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_700Bold_Italic,
  });
  const fontsReady = fontsLoaded || fontError !== null;
  const sessionReady = useAuthStore((state) => state.hydrated);
  const { status, storeUrl, showHint, dismissHint } = useVersionCheck();

  useEffect(() => {
    void useAuthStore.getState().hydrate();
    return setupQueryLifecycle();
  }, []);

  useEffect(() => {
    if (fontsReady && sessionReady) void SplashScreen.hideAsync();
  }, [fontsReady, sessionReady]);

  // Splash тримаємо, доки не готові шрифти й не відновлена сесія.
  if (!fontsReady || !sessionReady) return null;

  if (status === "required") {
    return (
      <>
        <StatusBar style="dark" />
        <UpdateRequiredScreen storeUrl={storeUrl} />
      </>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cabinet.background } }}
      />
      {showHint ? <UpdateHint storeUrl={storeUrl} onDismiss={dismissHint} /> : null}
    </QueryClientProvider>
  );
}
