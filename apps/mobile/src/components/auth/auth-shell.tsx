// Мобільна колонка AuthSplitShell (apps/web/src/components/auth-split-shell.tsx +
// styles/auth/login.scss): лого, заголовок .login-title, підзаголовок .login-subtitle і вміст.
// Права половина з фото на мобілці прихована. Спільна для входу, відновлення пароля й
// підтвердження пошти.
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrandLogo } from "@/icons/brand-logo";
import { cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HIT_SLOP = 12;

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  testID?: string;
};

export function AuthShell({ title, subtitle, children, testID }: AuthShellProps) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]} testID={testID}>
      <KeyboardAwareScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.x3}>
        <BrandLogo />
        <Text variant="display" color={cabinet.textStrong} style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text color={cabinet.textSubtle} style={styles.subtitle}>
          {subtitle}
        </Text>
        {children}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

/** Підкреслене посилання під формою (.login-back): «Повернутися до входу» тощо. */
export function AuthBackLink({ children, onPress, testID }: { children: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable accessibilityRole="link" hitSlop={HIT_SLOP} style={styles.back} onPress={onPress} testID={testID}>
      <Text variant="bodyMedium" color={cabinet.textStrong} style={styles.backText}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.surface,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.x3,
    paddingTop: spacing.x3,
    paddingBottom: spacing.x4,
  },
  title: {
    marginTop: spacing.x6,
  },
  subtitle: {
    marginTop: spacing.xl,
  },
  back: {
    alignSelf: "center",
    marginTop: spacing.x3,
  },
  backText: {
    textAlign: "center",
    textDecorationLine: "underline",
  },
});
