// Порт cabinet-empty-state.tsx (.cabinet-empty): біла картка з заголовком, текстом і діями.
// variant "soft" — легкий стан усередині списку (.cabinet-empty--soft).
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

type EmptyStateProps = {
  /** Ілюстрація над заголовком (.cabinet-empty-art) */
  art?: ReactNode;
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  variant?: "card" | "soft";
  testID?: string;
};

const CARD_PADDING_V = 48;

export function EmptyState({ art, title, description, actions, variant = "card", testID }: EmptyStateProps) {
  return (
    <View style={[styles.base, variant === "card" ? styles.card : styles.soft]} testID={testID}>
      {art}
      {title ? (
        <Text variant="heading" accessibilityRole="header" style={styles.center}>
          {title}
        </Text>
      ) : null}
      {typeof description === "string" ? (
        <Text color={cabinet.textSubtle} style={styles.center}>
          {description}
        </Text>
      ) : (
        description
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
