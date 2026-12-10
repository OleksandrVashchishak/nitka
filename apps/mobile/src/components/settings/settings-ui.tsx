// Спільні частини підекранів Налаштувань (settings.scss, @media max-width 720px, .is-mobile-detail):
// «назад + заголовок», картка (.cabinet-settings-card: білий, радіус 6, padding 20/16, gap 24),
// рядок списку (.cabinet-settings-export-row / -notif-row на #f9f9f9) і перемикач.
import type { ReactNode } from "react";
import { RefreshControl, StyleSheet, Switch, View, type ViewStyle } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackTitle } from "@/components/cabinet/page-header";
import { SlideChevronIcon } from "@/icons/inspiration-icons";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { PageLoader } from "@/ui/page-loader";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

type ShellProps = {
  title: string;
  testID: string;
  loading?: boolean;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function SettingsShell({ title, testID, loading, children, refreshing = false, onRefresh }: ShellProps) {
  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID={testID}>
      <ScreenGlow />
      <View style={styles.header}>
        <BackTitle title={title} />
      </View>
      {loading ? (
        <PageLoader label="Завантажуємо налаштування…" />
      ) : (
        <KeyboardAwareScrollView
          style={styles.flex}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          bottomOffset={spacing.x3}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </KeyboardAwareScrollView>
      )}
    </SafeAreaView>
  );
}

type CardProps = {
  title: string;
  children: ReactNode;
  /** .cabinet-settings-sessions / -export / -notif-card: gap 16 між заголовком і списком */
  list?: boolean;
  testID?: string;
};

export function SettingsCard({ title, children, list, testID }: CardProps) {
  return (
    <View style={[styles.card, list && styles.cardList]} testID={testID}>
      <Text variant="ctaTitle" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** .cabinet-settings-fields */
export function SettingsFields({ children }: { children: ReactNode }) {
  return <View style={styles.fields}>{children}</View>;
}

type RowProps = {
  icon: ReactNode;
  label: string;
  /** Пояснення під підписом (Figma «Settings / Сповіщення») */
  description?: string;
  end: ReactNode;
  /** Вкладене під рядком, на тому ж сірому тлі (частота нагадувань) */
  children?: ReactNode;
  style?: ViewStyle;
};

/** Рядок на сірому (#f9f9f9): іконка 24, підпис, дія справа. */
export function SettingsRow({ icon, label, description, end, children, style }: RowProps) {
  const main = (
    <View style={styles.rowMain}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowText}>
        <Text variant="labelM">{label}</Text>
        {description ? (
          <Text variant="caption" color={cabinet.textSubtle}>
            {description}
          </Text>
        ) : null}
      </View>
      {end}
    </View>
  );
  return (
    <View style={[styles.row, description && styles.rowTall, style]}>
      {main}
      {children}
    </View>
  );
}

type LinkRowProps = {
  label: string;
  icon?: ReactNode;
  testID?: string;
  onPress: () => void;
};

/** Білий рядок-перехід зі стрілочкою › (.cabinet-settings-nav-item на мобілці: min-height 52). */
export function SettingsLinkRow({ label, icon, testID, onPress }: LinkRowProps) {
  return (
    <Pressable feedback="overlay" accessibilityRole="button" testID={testID} onPress={onPress} style={styles.link}>
      {icon}
      <Text variant="settingsItem" style={styles.flex}>
        {label}
      </Text>
      <SlideChevronIcon size={18} color={cabinet.textMuted} />
    </Pressable>
  );
}

type ToggleProps = {
  value: boolean;
  label: string;
  disabled?: boolean;
  testID?: string;
  onChange: (next: boolean) => void;
};

/** SettingsToggle вебу: увімкнено — #ff4200, вимкнено — #d7d7d7. В апці — системний Switch. */
export function SettingsToggle({ value, label, disabled, testID, onChange }: ToggleProps) {
  return (
    <Switch
      value={value}
      disabled={disabled}
      accessibilityLabel={label}
      testID={testID}
      trackColor={{ false: cabinet.settingsToggleOff, true: brand.blaze }}
      thumbColor={cabinet.surface}
      ios_backgroundColor={cabinet.settingsToggleOff}
      onValueChange={(next) => {
        haptics.selection();
        onChange(next);
      }}
    />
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.x5,
    gap: spacing.xl,
  },
  card: {
    gap: spacing.x3,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.sm, // 6
    backgroundColor: cabinet.surface,
  },
  cardList: {
    gap: spacing.xl,
  },
  fields: {
    gap: spacing.xl,
  },
  row: {
    justifyContent: "center",
    gap: spacing.xl,
    minHeight: 48,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lx,
    borderRadius: radii.md,
    backgroundColor: cabinet.settingsRow,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 52,
    padding: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: cabinet.surface,
  },
  rowTall: {
    paddingVertical: spacing.lg,
  },
  rowMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  rowText: {
    flex: 1,
    gap: spacing.xxs,
  },
  rowIcon: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
