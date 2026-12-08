// Шапки кабінету: заголовок табу (cabinet-page-header.tsx) і «назад + заголовок»
// для розділів з «Ще» (cabinet-back-title.tsx). Меню профілю на мобілці у вебі
// приховане, тому його тут немає; дзвіночок — тільки на Огляді (крок 2.7).
import { router } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { BackIcon } from "@/icons/cabinet-icons";
import { fontScale, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const BACK_SIZE = 40; // .cabinet-back-button

type PageHeaderProps = {
  title: string;
  /** Кнопки справа (пошук, додати…) */
  actions?: ReactNode;
  /** Менший заголовок (24), коли справа багато кнопок («Бюджет») */
  compact?: boolean;
};

export function PageHeader({ title, actions, compact }: PageHeaderProps) {
  return (
    <View style={[styles.row, styles.pageRow]}>
      <Text
        variant={compact ? "heading" : "title"}
        accessibilityRole="header"
        style={styles.flex}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={fontScale.headerMin}
      >
        {title}
      </Text>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

type BackTitleProps = {
  title: string;
  end?: ReactNode;
};

export function BackTitle({ title, end }: BackTitleProps) {
  return (
    <View style={[styles.row, styles.backRow]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Назад"
        testID="header-back"
        style={styles.back}
        onPress={() => router.back()}
      >
        <BackIcon />
      </Pressable>
      <Text
        variant="heading"
        accessibilityRole="header"
        style={styles.flex}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={fontScale.headerMin}
      >
        {title}
      </Text>
      {end}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
  },
  backRow: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  /* Figma mobile-*: шапка табу має px 24, а вміст під нею — 16; екран дає 16, тут ще 8 */
  pageRow: {
    paddingHorizontal: spacing.md,
  },
  flex: {
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.x3,
  },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.lg,
  },
});
