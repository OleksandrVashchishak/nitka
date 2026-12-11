// Розумне планування — окремий екран у native stack кабінету, без нижнього меню.
// У вебі це повноекранний оверлей над Завданнями (/checklist?smart=1): «Назад до Завдань»,
// «Скасувати» і кінець плану повертають на Завдання. Тут те саме робить «назад» стека
// (свайп на iOS, системна «Назад» на Android). Кнопки й кінець плану ведуть саме на таб
// Завдання (dismissTo), навіть якщо під візардом інший таб (діплінк).
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { SmartPlanningWizard } from "@/components/smart-planning/smart-planning-wizard";
import { weddingQueryKey } from "@/hooks/use-couple-names";
import { getMyWedding } from "@/lib/dashboard-api";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ScreenSkeleton } from "@/ui/skeleton";

function leave() {
  router.dismissTo("/checklist");
}

export function SmartPlanningScreen() {
  const wedding = useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });

  let content;
  if (wedding.isPending) {
    content = <ScreenSkeleton variant="rows" label="Завантажуємо задачі…" bare />;
  } else if (wedding.isError || !wedding.data) {
    content = (
      <View style={styles.state}>
        <EmptyState
          testID="smart-error"
          title="Проблеми на сервері"
          description="Зараз кабінет недоступний. Почекай трохи і спробуй ще раз."
          actions={
            <Button tone="ink" size="m" onPress={() => void wedding.refetch()}>
              Спробувати ще
            </Button>
          }
        />
      </View>
    );
  } else {
    content = <SmartPlanningWizard wedding={wedding.data} onClose={leave} />;
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-smart-planning">
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  state: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.xl,
  },
});
