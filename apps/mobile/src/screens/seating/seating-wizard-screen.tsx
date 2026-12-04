// Візард розсадки — екран native stack поверх «Розсадки» (у вебі — повноекранний оверлей).
// «Скасувати» і свайп назад закривають без збереження; «Розсадити автоматично» зберігає
// чернетку (з наявною — перезбирає план) і повертає на «Розсадку».
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { guestsQueryKey } from "@/components/guests/query-keys";
import { SeatingWizard } from "@/components/seating/seating-wizard";
import { useSaveSeatingDraft, useSeating } from "@/components/seating/use-seating";
import { useCoupleNames } from "@/hooks/use-couple-names";
import { getGuestList } from "@/lib/guests-api";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace("/seating");
}

export function SeatingWizardScreen() {
  const guests = useQuery({ queryKey: guestsQueryKey, queryFn: getGuestList });
  const seating = useSeating();
  const save = useSaveSeatingDraft();
  const { ownerName, partnerName } = useCoupleNames();

  let content;
  if (guests.isPending || seating.isPending) {
    content = <PageLoader label="Завантажуємо гостей…" />;
  } else if (guests.isError || seating.isError) {
    content = (
      <View style={styles.state}>
        <EmptyState
          testID="seat-wiz-error"
          title="Проблеми на сервері"
          description={(guests.error ?? seating.error)?.message}
          actions={
            <Button
              tone="ink"
              size="m"
              onPress={() => {
                void guests.refetch();
                void seating.refetch();
              }}
            >
              Спробувати ще
            </Button>
          }
        />
      </View>
    );
  } else {
    const rebuild = seating.data.draft !== null;
    content = (
      <SeatingWizard
        guests={guests.data.guests}
        ownerName={ownerName}
        partnerName={partnerName}
        saving={save.isPending}
        onClose={leave}
        onComplete={(draft) => save.mutate({ draft, rebuild }, { onSuccess: leave })}
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-seating-wizard">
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
