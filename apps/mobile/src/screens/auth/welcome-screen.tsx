// Вітальний екран перед входом (тільки апка): один екран замість каруселі слайдів —
// фото, що це за апка, чотири головні можливості й одна дія внизу. Показується лише тим,
// хто ще не входив на цьому телефоні (`welcome-store`).
import { Image } from "expo-image";
import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthBar } from "@/components/auth/auth-shell";
import { BrandLogo } from "@/icons/brand-logo";
import { CabinetNavIcon, type CabinetNavIconName } from "@/icons/cabinet-nav-icon";
import { cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const HIT_SLOP = 12;
const HEADER_HEIGHT = 56; // як шапка AuthShell
const LOGO = { width: 130, height: 27 }; // шапка Огляду
const PHOTO_HEIGHT = 200;
const ICON_BOX = 44;
const photo = require("../../../assets/images/post-wedding.jpg");

const FEATURES: { icon: CabinetNavIconName; title: string; text: string }[] = [
  { icon: "tasks", title: "План підготовки", text: "Завдання з дедлайнами під вашу дату" },
  { icon: "guests", title: "Гості й розсадка", text: "Список гостей, відповіді й план столів" },
  { icon: "budget", title: "Бюджет і підрядники", text: "Витрати, оплати й контакти в одному місці" },
  { icon: "website", title: "Сайт-запрошення", text: "Запрошення для гостей за одним посиланням" },
];

export function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="welcome-screen">
      <ScreenGlow />
      <View style={styles.header}>
        <BrandLogo width={LOGO.width} height={LOGO.height} />
      </View>
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        <Image source={photo} style={styles.photo} contentFit="cover" accessible={false} />
        <Text variant="postHeadline" color={cabinet.textStrong} style={styles.title} accessibilityRole="header">
          Плануйте весілля без стресу
        </Text>
        <Text variant="bodyRelaxed" color={cabinet.textMuted} style={styles.subtitle}>
          Усе для підготовки — в одній апці, разом із партнером.
        </Text>
        <View style={styles.features}>
          {FEATURES.map((feature) => (
            <View key={feature.icon} style={styles.feature}>
              <View style={styles.iconBox}>
                <CabinetNavIcon name={feature.icon} size={22} />
              </View>
              <View style={styles.featureText}>
                <Text variant="bodyStrong" color={cabinet.textStrong}>
                  {feature.title}
                </Text>
                <Text variant="small" color={cabinet.textMuted}>
                  {feature.text}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <AuthBar>
        <Button testID="welcome-start" tone="ink" fullWidth onPress={() => router.push("/register")}>
          Почати планування
        </Button>
        <View style={styles.login}>
          <Text color={cabinet.textMuted}>Вже є акаунт?</Text>
          <Pressable accessibilityRole="link" hitSlop={HIT_SLOP} testID="welcome-login" onPress={() => router.push("/login")}>
            <Text variant="link" color={cabinet.link}>
              Увійти
            </Text>
          </Pressable>
        </View>
      </AuthBar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    height: HEADER_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.x3,
  },
  photo: {
    width: "100%",
    height: PHOTO_HEIGHT,
    borderRadius: radii.x3,
    backgroundColor: cabinet.photoBackground,
  },
  title: {
    marginTop: spacing.x3,
  },
  subtitle: {
    marginTop: spacing.md,
  },
  features: {
    marginTop: spacing.x3,
    gap: spacing.xl,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  iconBox: {
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: radii.xl,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.surface,
  },
  featureText: {
    flex: 1,
    gap: spacing.xxs,
  },
  login: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: spacing.xs,
  },
});
