// Sentry — до всього іншого, щоб ловити й помилки під час старту
import { Sentry } from "@/lib/sentry-init";
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_600SemiBold_Italic,
  Montserrat_700Bold,
  Montserrat_700Bold_Italic,
  useFonts,
} from "@expo-google-fonts/montserrat";
import { CormorantGaramond_600SemiBold_Italic } from "@expo-google-fonts/cormorant-garamond";
import { Unbounded_400Regular, Unbounded_500Medium, Unbounded_700Bold } from "@expo-google-fonts/unbounded";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, type ReactNode } from "react";
import { LogBox, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { OfflineBannerLayout } from "@/components/app/offline-banner";
import { UpdateHint } from "@/components/app/update-hint";
import { useVersionCheck } from "@/hooks/use-version-check";
import { useAuthStore } from "@/lib/auth-store";
import { setupConnection } from "@/lib/connection";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { useWelcomeStore } from "@/lib/welcome-store";
import { persistOptions, queryClient, setupQueryLifecycle } from "@/lib/query-client";
import { UpdateRequiredScreen } from "@/screens/update/update-required-screen";
import { cabinet } from "@/theme";
import { ContentColumn } from "@/ui/content-column";
import { ToastViewport } from "@/ui/toast";

void SplashScreen.preventAutoHideAsync();

// Хибне попередження Reanimated 4 у зв'язці з React Compiler (масиви залежностей
// у хуки Reanimated код апки не передає). Банер LogBox від нього перекривав нижнє
// меню й ламав Maestro-флоу. Тільки dev; інші попередження показуються як завжди.
LogBox.ignoreLogs(["[Reanimated] Dependencies should only be used on the web"]);

function Providers({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <ContentColumn>
            <BottomSheetModalProvider>
              <OfflineBannerLayout>{children}</OfflineBannerLayout>
              <ToastViewport />
            </BottomSheetModalProvider>
          </ContentColumn>
        </PersistQueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

function RootLayout() {
  // Тільки накреслення з theme/typography.ts → families.
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_600SemiBold_Italic,
    Montserrat_700Bold,
    Montserrat_700Bold_Italic,
    Unbounded_400Regular,
    Unbounded_500Medium,
    Unbounded_700Bold,
    CormorantGaramond_600SemiBold_Italic,
  });
  const fontsReady = fontsLoaded || fontError !== null;
  const authReady = useAuthStore((state) => state.hydrated);
  const draftReady = useOnboardingStore((state) => state.hydrated);
  const welcomeReady = useWelcomeStore((state) => state.hydrated);
  const sessionReady = authReady && draftReady && welcomeReady;
  const signedIn = useAuthStore((state) => state.user !== null);
  // Онбординг реєстрації після створення акаунта ще не завершено — кабінет поки закритий.
  const onboarding = useOnboardingStore((state) => state.active);
  const inCabinet = signedIn && !onboarding;
  const { status, storeUrl, showHint, dismissHint } = useVersionCheck();

  useEffect(() => {
    void useAuthStore.getState().hydrate();
    void useOnboardingStore.getState().hydrate();
    void useWelcomeStore.getState().hydrate();
    const cleanupQuery = setupQueryLifecycle();
    const cleanupConnection = setupConnection();
    return () => {
      cleanupQuery();
      cleanupConnection();
    };
  }, []);

  // Хто хоч раз увійшов чи зареєструвався, тому вітальний екран більше не показуємо.
  useEffect(() => {
    if (signedIn) useWelcomeStore.getState().markSeen();
  }, [signedIn]);

  useEffect(() => {
    if (fontsReady && sessionReady) void SplashScreen.hideAsync();
  }, [fontsReady, sessionReady]);

  // Splash тримаємо, доки не готові шрифти й не відновлена сесія.
  if (!fontsReady || !sessionReady) return null;

  if (status === "required") {
    return (
      <Providers>
        <UpdateRequiredScreen storeUrl={storeUrl} />
      </Providers>
    );
  }

  return (
    <Providers>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cabinet.background } }}>
        <Stack.Protected guard={inCabinet}>
          <Stack.Screen name="(cabinet)" />
        </Stack.Protected>
        <Stack.Protected guard={!inCabinet}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        {/* Посилання з листа «Новий пароль» (4.5a) відкривається за будь-якого стану сесії, як у вебі */}
        <Stack.Screen name="reset-password" options={{ contentStyle: { backgroundColor: cabinet.background } }} />
        {/* Запрошення партнера (4.5b): реєстрація / вхід і прийняття на одному екрані */}
        <Stack.Screen name="partner-invite/[token]" options={{ contentStyle: { backgroundColor: cabinet.cream } }} />
        {/* План дня (4.5c): запрошення з листа і спільне посилання; переглядати план можна й без акаунта */}
        <Stack.Screen name="day-plan/invite/[token]" options={{ contentStyle: { backgroundColor: cabinet.surface } }} />
        <Stack.Screen
          name="day-plan/shared/[token]"
          options={{ contentStyle: { backgroundColor: cabinet.dayPlanSharedBg } }}
        />
      </Stack>
      {showHint ? <UpdateHint storeUrl={storeUrl} onDismiss={dismissHint} /> : null}
    </Providers>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
});

export default Sentry.wrap(RootLayout);
