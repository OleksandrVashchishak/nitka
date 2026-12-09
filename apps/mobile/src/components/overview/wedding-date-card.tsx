// Стартовий огляд без дати: помітна картка «Коли весілля?» з полем дати замість дрібного посилання.
// Дата зберігається одразу після вибору (як у Профілі), і огляд переходить на відлік днів.
import { StyleSheet, View } from "react-native";

import { WeddingDateField } from "@/components/settings/wedding-date-field";
import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

export function WeddingDateCard() {
  return (
    <View style={styles.card} testID="overview-add-date">
      <View style={styles.texts}>
        <Text variant="ctaTitle" accessibilityRole="header">
          Коли весілля?
        </Text>
        <Text variant="bodyMedium" color={cabinet.textSubtle}>
          Додайте дату — порахуємо дні до весілля й розкладемо задачі в часі.
        </Text>
      </View>
      <WeddingDateField label="" testID="overview-wedding-date" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.liftShadow,
  },
  texts: {
    gap: spacing.md,
  },
});
