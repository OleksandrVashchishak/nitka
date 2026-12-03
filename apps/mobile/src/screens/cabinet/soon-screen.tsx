// Розділи, що не ввійшли в першу версію (крок 2.10): «Скоро в апці».
// В адаптиві такого стану немає, тексти — тільки апки. Кожен розділ замінює
// свій маршрут справжнім екраном у фазі 4.
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { BackTitle } from "@/components/cabinet/page-header";
import { cabinet, spacing } from "@/theme";

export function SectionSoonScreen({ title, testID }: { title: string; testID: string }) {
  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID={testID}>
      <View style={styles.header}>
        <BackTitle title={title} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <EmptyState
          testID="section-soon"
          title="Скоро в апці"
          description="Ми ще готуємо цей розділ для апки. Поки що він доступний на сайті fata.studio."
        />
      </ScrollView>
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
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
});
