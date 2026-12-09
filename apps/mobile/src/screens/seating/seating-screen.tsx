// «Розсадка» (couple-seating-page.tsx). Без чернетки — порожній стан: є гості → «Розпочати
// розсадку» (візард), немає → «Додати гостей». З чернеткою — план (SeatingPlanView).
// «Імпорт CSV» з вебу не переносимо: імпорту в апці немає (список гостей — крок 1.5).
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { BackTitle } from "@/components/cabinet/page-header";
import { guestsQueryKey } from "@/components/guests/query-keys";
import { guestsPhrase } from "@/components/seating/seating-wizard-state";
import { SeatingPlanView } from "@/components/seating/seating-plan-view";
import { useSeating } from "@/components/seating/use-seating";
import { useCoupleNames } from "@/hooks/use-couple-names";
import { PlusCircleIcon } from "@/icons/day-plan-icons";
import { getGuestList } from "@/lib/guests-api";
import { brand, cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const emptyArt = require("../../../assets/images/seating-empty.svg");

const ART = { width: 310, height: 202 }; // .cabinet-seating-empty-art: min(310px, 78vw)
const ART_MAX_SHARE = 0.78;

export function SeatingScreen() {
  const guests = useQuery({ queryKey: guestsQueryKey, queryFn: getGuestList });
  const seating = useSeating();
  const { ownerName, partnerName } = useCoupleNames();
  // Перезбір візардом видаляє план (plan → null) — тоді план збирається наново (key, як planEpoch
  // у вебі). Зміна груп чи «Від’єднати» міняє лише чернетку: план лишається змонтованим.
  const plan = seating.data?.plan;
  const [epoch, setEpoch] = useState(0);
  const [prevPlan, setPrevPlan] = useState(plan);
  if (plan !== prevPlan) {
    setPrevPlan(plan);
    if (plan === null && prevPlan) setEpoch((n) => n + 1);
  }

  const refreshing = guests.isRefetching || seating.isRefetching;
  function refresh() {
    void guests.refetch();
    void seating.refetch();
  }

  let content;
  if (guests.isPending || seating.isPending) {
    content = <PageLoader label="Завантажуємо розсадку…" />;
  } else if (guests.isError || seating.isError) {
    content = (
      <View style={styles.body}>
        <EmptyState
          testID="seating-error"
          title="Проблеми на сервері"
          description={(guests.error ?? seating.error)?.message}
          actions={
            <Button tone="ink" size="m" testID="seating-retry" onPress={refresh}>
              Спробувати ще
            </Button>
          }
        />
      </View>
    );
  } else if (seating.data.draft) {
    const { draft } = seating.data;
    // Нові столи з візарда теж збирають план наново.
    return (
      <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-seating">
        <ScreenGlow />
        <SeatingPlanView
          key={`${epoch}:${JSON.stringify(draft.tables)}`}
          guests={guests.data.guests}
          draft={draft}
          initialPlan={seating.data.plan}
          ownerName={ownerName}
          partnerName={partnerName}
          refreshing={guests.isRefetching}
          onRefresh={() => void guests.refetch()}
        />
      </SafeAreaView>
    );
  } else {
    const guestCount = guests.data.stats.total;
    content = (
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <SeatingEmpty guestCount={guestCount} />
      </ScrollView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-seating">
      <ScreenGlow />
      <View style={styles.header}>
        <BackTitle title="Розсадка" />
      </View>
      {content}
    </SafeAreaView>
  );
}

function SeatingEmpty({ guestCount }: { guestCount: number }) {
  const hasGuests = guestCount > 0;
  return (
    <EmptyState
      testID="seating-empty"
      fill
      art={<Image source={emptyArt} style={styles.art} contentFit="contain" accessible={false} />}
      title={
        <Text variant="seatEmptyTitle" accessibilityRole="header" style={styles.title}>
          {hasGuests ? (
            <>
              <Text variant="seatEmptyTitle" color={brand.blaze}>
                {guestsPhrase(guestCount)}
              </Text>{" "}
              чекають на те, щоб ви їх розсадили
            </>
          ) : (
            "Для того, щоб розпочати розсадку, внесіть своїх гостей"
          )}
        </Text>
      }
      description="Розсадіть гостей, побудуйте дизайн посадкової карти, іменні таблички на столи — все в одному місці."
      actions={
        hasGuests ? (
          <Button tone="ink" size="m" fullWidth testID="seating-start" onPress={() => router.push("/seating-wizard")}>
            Розпочати розсадку
          </Button>
        ) : (
          <Button
            tone="ink"
            size="m"
            fullWidth
            icon={<PlusCircleIcon color={brand.lime} />}
            testID="seating-add-guests"
            onPress={() => router.dismissTo("/guests")}
          >
            Додати гостей
          </Button>
        )
      }
    />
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
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  art: {
    width: `${ART_MAX_SHARE * 100}%`,
    maxWidth: ART.width,
    aspectRatio: ART.width / ART.height,
  },
  // Як .center в EmptyState: на Android курсив/жирний текст у центрованому батьку міряється впритул
  title: {
    alignSelf: "stretch",
    textAlign: "center",
  },
});
