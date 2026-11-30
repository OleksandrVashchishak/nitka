// Заглушки розділів кабінету (крок 1.4): тільки шапка, щоб пройти навігацію.
// Кожну замінює справжній екран на своєму кроці (PLAN.md, фази 1–4).
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackTitle, PageHeader } from "@/components/cabinet/page-header";
import { BellIcon } from "@/icons/cabinet-icons";
import { BrandLogo } from "@/icons/brand-logo";
import { useAuthStore } from "@/lib/auth-store";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";

function Screen({ header, children, testID }: { header: ReactNode; children?: ReactNode; testID: string }) {
  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID={testID}>
      <View style={styles.header}>{header}</View>
      <ScrollView contentContainerStyle={styles.body}>{children}</ScrollView>
    </SafeAreaView>
  );
}

/** Огляд на мобілці: лого зліва, дзвіночок справа (меню профілю у вебі приховане). */
export function OverviewStubScreen() {
  return (
    <Screen
      testID="screen-overview"
      header={
        <View style={styles.brandRow}>
          <BrandLogo />
          <View accessibilityRole="button" accessibilityLabel="Сповіщення" testID="header-bell">
            <BellIcon />
          </View>
        </View>
      }
    />
  );
}

export function TabStubScreen({ title, testID }: { title: string; testID: string }) {
  return <Screen testID={testID} header={<PageHeader title={title} />} />;
}

export function SectionStubScreen({ title, testID }: { title: string; testID: string }) {
  return <Screen testID={testID} header={<BackTitle title={title} />} />;
}

/** У мобільному адаптиві «Вийти з акаунту» живе тільки в Налаштуваннях. */
export function SettingsStubScreen() {
  const logout = useAuthStore((state) => state.logout);
  return (
    <Screen testID="screen-settings" header={<BackTitle title="Налаштування" />}>
      <Button tone="outline" size="m" testID="settings-logout" onPress={() => void logout()}>
        Вийти з акаунту
      </Button>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  body: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
});
