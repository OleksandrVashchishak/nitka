// Стартовий огляд без дати: картка «Коли весілля?» у вигляді карток-закликів, праворуч — поле дати.
// Дата зберігається одразу після вибору (як у Профілі), і огляд переходить на відлік днів.
import { StyleSheet, View } from "react-native";

import { WeddingDateField } from "@/components/settings/wedding-date-field";

import { CtaCard } from "./cta-card";

const FIELD_WIDTH = 156; // вміщає «дд.мм.рррр» і іконку календаря

export function WeddingDateCard() {
  return (
    <CtaCard
      icon="dayplan"
      title="Коли весілля?"
      testID="overview-add-date"
      action={
        <View style={styles.field}>
          <WeddingDateField label="" testID="overview-wedding-date" />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  field: {
    width: FIELD_WIDTH,
  },
});
