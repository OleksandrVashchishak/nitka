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
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { UpdateHint } from "@/components/app/update-hint";
import { useVersionCheck } from "@/hooks/use-version-check";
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
  const { status, storeUrl, showHint, dismissHint } = useVersionCheck();

  useEffect(() => {
    if (fontsReady) void SplashScreen.hideAsync();
  }, [fontsReady]);

  if (!fontsReady) return null;

  if (status === "required") {
    return (
      <>
        <StatusBar style="dark" />
        <UpdateRequiredScreen storeUrl={storeUrl} />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cabinet.background } }}
      />
      {showHint ? <UpdateHint storeUrl={storeUrl} onDismiss={dismissHint} /> : null}
    </>
  );
}
