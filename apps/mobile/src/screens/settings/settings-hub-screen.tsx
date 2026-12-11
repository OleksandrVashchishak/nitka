// Хаб Налаштувань (крок 2.6) — couple-settings-page.tsx на мобілці (.is-mobile-hub):
// фото пари з кнопкою «Змінити фото» і рожевим сяйвом, імена, серце й дата,
// пункти «Профіль» / «Безпека і дані» / «Сповіщення», «Вийти з акаунту» з підтвердженням.
// У вебі підрозділ відкривається на тій самій сторінці, в апці — екраном стека (свайп назад).
// Понад веб: стрілочки › на пунктах, унизу «Політика конфіденційності» й версія апки.
import Constants from "expo-constants";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

import { BackTitle } from "@/components/cabinet/page-header";
import { forceFeedbackPrompt } from "@/components/feedback/use-feedback-prompt";
import { coupleLabel, SECTION_TITLES, shortWeddingDate, type SettingsSection } from "@/components/settings/settings";
import { SettingsLinkRow } from "@/components/settings/settings-ui";
import { useWedding, useWeddingPatch } from "@/components/settings/use-settings";
import { HeartIcon, LogoutIcon, PhotoEditIcon, ProfileIcon, SettingsBellIcon, ShieldIcon } from "@/icons/settings-icons";
import { useAuthStore } from "@/lib/auth-store";
import { haptics } from "@/lib/haptics";
import { imageUrl } from "@/lib/image-url";
import { siteUrl } from "@/lib/site-url";
import { getErrorMessage, toast } from "@/lib/toast";
import { uploadImage } from "@/lib/upload-image";
import { brand, cabinet, radii, spacing } from "@/theme";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { ScreenSkeleton } from "@/ui/skeleton";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

/** .cabinet-settings-photo */
const PHOTO = 208;
/** .cabinet-settings-photo-edit */
const PHOTO_EDIT = 40;
/** .cabinet-settings-side.is-hub::before: еліпс 280×220, top 40, прозорість 0.35 → 0 на 70% */
const GLOW = { width: 280, height: 220, top: 40, opacity: 0.35 };
/** .cabinet-settings-nav: max-width 342 */
const NAV_MAX = 342;
/** Запасне фото, як у вебі */
const FALLBACK_PHOTO = "/landing/couple.jpg";
const APP_VERSION = Constants.expoConfig?.version ?? "";

const SECTIONS: { id: SettingsSection; icon: ReactNode; href: Href }[] = [
  { id: "profile", icon: <ProfileIcon />, href: "/settings/profile" },
  { id: "security", icon: <ShieldIcon />, href: "/settings/security" },
  { id: "notifications", icon: <SettingsBellIcon />, href: "/settings/notifications" },
];

export function SettingsHubScreen() {
  const userName = useAuthStore((state) => state.user?.name ?? "");
  const logout = useAuthStore((state) => state.logout);
  const { data: wedding, isPending, refetch, isRefetching } = useWedding();
  const patch = useWeddingPatch();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  async function changePhoto() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
      if (result.canceled || !result.assets[0]) return;
      setPhotoBusy(true);
      const asset = result.assets[0];
      const uploaded = await uploadImage({ uri: asset.uri, width: asset.width, height: asset.height });
      await patch.mutateAsync({ patch: { couplePhotoUrl: uploaded.url }, success: "Фото оновлено" });
    } catch (err) {
      haptics.error();
      toast.error("Не завантажено фото", getErrorMessage(err));
    } finally {
      setPhotoBusy(false);
    }
  }

  async function confirmLogout() {
    setLogoutBusy(true);
    await logout(); // сесія стерта — корінь апки сам веде на вхід
  }

  const dateLabel = shortWeddingDate(wedding);
  const photo = imageUrl(wedding?.couplePhotoUrl?.trim() || FALLBACK_PHOTO);

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-settings">
      <ScreenGlow />
      <View style={styles.header}>
        <BackTitle title="Налаштування" />
      </View>
      {isPending ? (
        <ScreenSkeleton variant="rows" label="Завантажуємо налаштування…" bare />
      ) : (
        <ScrollView
          contentContainerStyle={styles.body}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
        >
          <Svg width={GLOW.width} height={GLOW.height} style={styles.glow} pointerEvents="none">
            <Defs>
              <RadialGradient id="settings-glow" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0" stopColor={cabinet.settingsGlow} stopOpacity={GLOW.opacity} />
                <Stop offset="0.7" stopColor={cabinet.settingsGlow} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={GLOW.width / 2} cy={GLOW.height / 2} rx={GLOW.width / 2} ry={GLOW.height / 2} fill="url(#settings-glow)" />
          </Svg>

          <View style={styles.photoWrap}>
            <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" transition={200} accessible={false} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Змінити фото"
              accessibilityState={{ busy: photoBusy, disabled: photoBusy }}
              disabled={photoBusy}
              testID="settings-photo-edit"
              hitSlop={spacing.xs}
              onPress={() => void changePhoto()}
              style={({ pressed }) => [styles.photoEdit, pressed && styles.photoEditPressed, photoBusy && styles.busy]}
            >
              {photoBusy ? <ActivityIndicator color={cabinet.text} /> : <PhotoEditIcon />}
            </Pressable>
          </View>

          <View style={styles.couple}>
            <Text variant="statValue" style={styles.center} testID="settings-couple">
              {coupleLabel(wedding, userName)}
            </Text>
            <View style={styles.meta}>
              <HeartIcon />
              {dateLabel ? <Text variant="labelM">{dateLabel}</Text> : null}
            </View>
          </View>

          <View style={styles.nav} accessibilityLabel="Розділи налаштувань">
            {SECTIONS.map((section) => (
              <SettingsLinkRow
                key={section.id}
                icon={section.icon}
                label={SECTION_TITLES[section.id]}
                testID={`settings-nav-${section.id}`}
                onPress={() => router.push(section.href)}
              />
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            testID="settings-logout"
            onPress={() => setLogoutOpen(true)}
            style={({ pressed }) => [styles.logout, pressed && styles.logoutPressed]}
          >
            <LogoutIcon color={brand.blaze} />
            <Text variant="settingsItem">Вийти з акаунту</Text>
          </Pressable>

          <View style={styles.about}>
            <Pressable
              accessibilityRole="link"
              testID="settings-privacy"
              hitSlop={spacing.md}
              onPress={() => void Linking.openURL(siteUrl("/privacy"))}
            >
              {({ pressed }) => (
                <Text variant="small" color={cabinet.textSubtle} style={[styles.underline, pressed && styles.busy]}>
                  Політика конфіденційності
                </Text>
              )}
            </Pressable>
            {APP_VERSION ? (
              <Text variant="small" color={cabinet.textMuted} testID="settings-version">
                {`Версія ${APP_VERSION}`}
              </Text>
            ) : null}
            {__DEV__ ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void forceFeedbackPrompt().then(() => {
                    toast.success("Картка відгуку на Огляді");
                    router.navigate("/");
                  });
                }}
                testID="settings-dev-feedback-prompt"
              >
                <Text variant="small" color={cabinet.textMuted} style={styles.underline}>
                  Тест: показати картку відгуку
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      )}

      <ConfirmSheet
        open={logoutOpen}
        title="Вийти з акаунту?"
        description="Ви впевнені, що хочете вийти з акаунту?"
        confirmLabel="Так, вийти"
        loading={logoutBusy}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => void confirmLogout()}
      />
    </SafeAreaView>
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
  body: {
    alignItems: "center",
    gap: spacing.x3,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.x5,
  },
  glow: {
    position: "absolute",
    top: spacing.xl + GLOW.top,
    alignSelf: "center",
  },
  photoWrap: {
    width: PHOTO,
    height: PHOTO,
  },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    backgroundColor: cabinet.line,
  },
  photoEdit: {
    position: "absolute",
    right: spacing.xs,
    bottom: spacing.xs,
    width: PHOTO_EDIT,
    height: PHOTO_EDIT,
    borderRadius: PHOTO_EDIT / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.lime,
  },
  photoEditPressed: {
    backgroundColor: cabinet.limeHover,
  },
  busy: {
    opacity: 0.6,
  },
  couple: {
    alignItems: "center",
    gap: spacing.md,
  },
  center: {
    textAlign: "center",
  },
  meta: {
    alignItems: "center",
    gap: spacing.xs,
  },
  nav: {
    alignSelf: "stretch",
    maxWidth: NAV_MAX,
    width: "100%",
    marginHorizontal: "auto",
    gap: spacing.md,
  },
  logout: {
    marginTop: spacing.x3, // .cabinet-settings-logout: margin-top 24 поверх gap
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
  },
  logoutPressed: {
    backgroundColor: cabinet.pressOverlay,
  },
  about: {
    alignItems: "center",
    gap: spacing.sm,
  },
  underline: {
    textDecorationLine: "underline",
  },
});
