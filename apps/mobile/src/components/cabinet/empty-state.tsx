// Порт cabinet-empty-state.tsx (.cabinet-empty): біла картка з заголовком, текстом і діями.
// variant "soft" — легкий стан усередині списку (.cabinet-empty--soft).
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

type EmptyStateProps = {
  /** Ілюстрація над заголовком (.cabinet-empty-art) */
  art?: ReactNode;
  /** Рядок — заголовок шторки (heading); вузол — власний заголовок (напр. з акцентом). */
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  variant?: "card" | "soft";
  /** Картка розтягується на всю висоту екрана, вміст по центру (.cabinet-empty min-height на мобілці) */
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const CARD_PADDING_V = 48;

export function EmptyState({
  art,
  title,
  description,
  actions,
  variant = "card",
  fill,
  style,
  testID,
}: EmptyStateProps) {
  const content = (
    <>
      {art}
      {typeof title === "string" ? (
        <Text
          variant="heading"
          accessibilityRole="header"
          style={styles.center}
        >
          {title}
        </Text>
      ) : (
        title
      )}
      {typeof description === "string" ? (
        <Text color={cabinet.textSubtle} style={styles.center}>
          {description}
        </Text>
      ) : (
        description
      )}
    </>
  );

  return (
    <View
      style={[
        styles.base,
        variant === "card" ? styles.card : styles.soft,
        fill && styles.fill,
        style,
      ]}
      testID={testID}
    >
      {fill ? (
        // Низький екран (горизонталь на планшеті): вміст гортається, а не обрізається (QA-BUGS №34).
        <ScrollView
          style={styles.fillScroll}
          contentContainerStyle={styles.fillBody}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    gap: spacing.xxl,
  },
  card: {
    marginTop: spacing.x3,
    paddingVertical: CARD_PADDING_V,
    paddingHorizontal: spacing.x3,
    borderRadius: radii.x3,
    backgroundColor: cabinet.surface,
  },
  // Вміст по центру вільного місця, дії притиснуті до низу картки.
  fill: {
    flex: 1,
    justifyContent: "space-between",
    paddingVertical: spacing.x3,
  },
  fillScroll: {
    flex: 1,
    alignSelf: "stretch",
  },
  fillBody: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xxl,
  },
  soft: {
    paddingTop: spacing.x3,
    paddingHorizontal: spacing.md,
  },
  // На Android текст у батька з alignItems: center міряється впритул, і курсив губить
  // другий рядок («Проблеми на сервері» → «Проблеми на»): тягнемо на всю ширину.
  center: {
    alignSelf: "stretch",
    textAlign: "center",
  },
  actions: {
    alignSelf: "stretch",
    gap: spacing.lg,
  },
});
