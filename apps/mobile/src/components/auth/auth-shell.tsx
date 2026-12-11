// Оболонка екранів входу, відновлення пароля й підтвердження пошти — у стилі кабінету апки,
// а не мобільної колонки сайту: сірий фон з рожевим сяйвом (як Огляд і Налаштування), зверху лого
// або стрілка «назад» (як BackTitle), заголовок Montserrat 600 italic, форма — біла картка без рамок.
// Кнопки дій екрана — завжди в закріпленому низу (AuthBar), який їде над клавіатурою.
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { BackIcon } from "@/icons/cabinet-icons";
import { BrandLogo } from "@/icons/brand-logo";
import { cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const HIT_SLOP = 12;
const BACK_SIZE = 40; // .cabinet-back-button, як у BackTitle
const HEADER_HEIGHT = 56;
const LOGO = { width: 130, height: 27 }; // шапка Огляду
const BUTTON_HEIGHT = 56; // Button size="l"
/** Висота закріпленого низу з однією кнопкою: поле у фокусі не ховається під ним */
export const AUTH_BAR_HEIGHT = spacing.xl * 2 + BUTTON_HEIGHT;

type AuthShellProps = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  /** Стрілка «назад» замість лого (внутрішні екрани: відновлення пароля, лист). */
  onBack?: () => void;
  backTestID?: string;
  /** Кнопки дій екрана: закріплений низ (AuthBar). */
  actions?: ReactNode;
  testID?: string;
};

export function AuthShell({ title, subtitle, children, onBack, backTestID, actions, testID }: AuthShellProps) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID={testID}>
      <ScreenGlow />
      <View style={styles.header}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Назад"
            hitSlop={HIT_SLOP}
            testID={backTestID ?? "header-back"}
            style={styles.back}
            onPress={onBack}
          >
            <BackIcon />
          </Pressable>
        ) : (
          <BrandLogo width={LOGO.width} height={LOGO.height} />
        )}
      </View>
      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bottomOffset={spacing.x3 + AUTH_BAR_HEIGHT}
      >
        <Text variant="postHeadline" color={cabinet.textStrong} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodyRelaxed" color={cabinet.textMuted} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
        {children ? <View style={styles.body}>{children}</View> : null}
      </KeyboardAwareScrollView>
      <AuthBar>{actions}</AuthBar>
    </SafeAreaView>
  );
}

/**
 * Закріплений низ екранів входу й реєстрації: кнопки дій завжди тут, над клавіатурою.
 * Головна дія — на всю ширину; «Назад» / «Пропустити» — ліворуч від неї (AuthPair).
 */
export function AuthBar({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    // Над клавіатурою safe area знизу не потрібна: зсуваємо низ на неї назад.
    <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
      <View style={[styles.bar, { paddingBottom: spacing.xl + insets.bottom }]}>{children}</View>
    </KeyboardStickyView>
  );
}

/** Дві кнопки поруч у закріпленому низу: другорядна ліворуч, головна праворуч. */
export function AuthPair({ start, end }: { start: ReactNode; end: ReactNode }) {
  return (
    <View style={styles.pair}>
      <View style={styles.pairItem}>{start}</View>
      <View style={styles.pairItem}>{end}</View>
    </View>
  );
}

/** Біла картка форми без рамки (як картки кабінету). */
export function AuthCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

/** Текстове посилання під карткою: «Змінити електронну пошту» тощо. */
export function AuthBackLink({ children, onPress, testID }: { children: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable accessibilityRole="link" hitSlop={HIT_SLOP} style={styles.link} onPress={onPress} testID={testID}>
      <Text variant="link" color={cabinet.textStrong} style={styles.linkText}>
        {children}
      </Text>
    </Pressable>
  );
}

/** Помилка сервера у формі (невірний пароль тощо): червоний текст поруч із полями, а не тост угорі. */
export function AuthFormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text variant="small" color={cabinet.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
      {message}
    </Text>
  );
}

/** Роздільник «або» між входом поштою і Google. */
export function AuthDivider() {
  return (
    <View style={styles.or}>
      <View style={styles.orLine} />
      <Text variant="small" color={cabinet.textSubtle}>
        або
      </Text>
      <View style={styles.orLine} />
    </View>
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
    alignItems: "flex-start",
    paddingHorizontal: spacing.xl,
  },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    marginLeft: -spacing.md, // іконка на одній лінії з текстом нижче
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.lg,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.x3,
  },
  subtitle: {
    marginTop: spacing.md,
  },
  body: {
    marginTop: spacing.x3,
    gap: spacing.xl,
  },
  card: {
    padding: spacing.xxl,
    gap: spacing.xl,
    borderRadius: radii.x3,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.planCardShadow,
  },
  bar: {
    gap: spacing.lg,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    backgroundColor: cabinet.background,
  },
  pair: {
    flexDirection: "row",
    gap: spacing.ml,
  },
  pairItem: {
    flex: 1,
  },
  link: {
    alignSelf: "center",
    paddingVertical: spacing.xs,
  },
  linkText: {
    textAlign: "center",
  },
  or: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: cabinet.divider,
  },
});
