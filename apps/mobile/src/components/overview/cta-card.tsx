// Картка-заклик стартового огляду: лаймове коло з іконкою, назва з підказкою і дія праворуч
// (світла кнопка «Внести»: чорною на огляді лишається лише головна дія). Спільна для «Коли весілля?» і порожніх розділів.
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { CabinetNavIcon, type CabinetNavIconName } from "@/icons/cabinet-nav-icon";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

const ICON_CIRCLE = 40;
const ICON_GLYPH = 20;

type Props = {
  icon: CabinetNavIconName;
  title: string;
  hint?: string;
  action: ReactNode;
  testID?: string;
};

export function CtaCard({ icon, title, hint, action, testID }: Props) {
  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.icon}>
        <CabinetNavIcon name={icon} size={ICON_GLYPH} color={brand.ink} />
      </View>
      <View style={styles.texts}>
        <Text variant="ctaTitle">{title}</Text>
        {hint ? (
          <Text variant="small" color={cabinet.textSubtle} numberOfLines={1}>
            {hint}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  icon: {
    width: ICON_CIRCLE,
    height: ICON_CIRCLE,
    borderRadius: ICON_CIRCLE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.lime,
  },
  texts: {
    flex: 1,
    gap: spacing.xxs,
  },
});
