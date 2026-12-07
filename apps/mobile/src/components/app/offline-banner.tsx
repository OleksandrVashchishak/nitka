// «Немає зʼєднання» (крок 4.8): темна смуга на місці статус-бару, поки сервер недосяжний
// (`connection.ts`). Смуга стоїть у потоці над екранами й зсуває їх униз — нічого не перекриває.
// Екрани під нею — у власному SafeAreaProvider: верхній відступ уже зайняла смуга.
import { onlineManager } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { useSyncExternalStore, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import { brand, spacing } from "@/theme";
import { Text } from "@/ui/text";

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const getOnline = () => onlineManager.isOnline();

export function useOnline() {
  return useSyncExternalStore(subscribe, getOnline);
}

/** Смуга (коли офлайн) і під нею — екрани апки. */
export function OfflineBannerLayout({ children }: { children: ReactNode }) {
  const online = useOnline();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style={online ? "dark" : "light"} />
      {online ? null : (
        <View
          style={[styles.strip, { paddingTop: insets.top }]}
          accessibilityLiveRegion="polite"
          testID="offline-banner"
        >
          <Text variant="chip" color={brand.lime}>
            Немає зʼєднання
          </Text>
        </View>
      )}
      <SafeAreaProvider style={styles.root}>{children}</SafeAreaProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  strip: {
    alignItems: "center",
    paddingBottom: spacing.sm,
    backgroundColor: brand.ink,
  },
});
