// «План дня» — крок 2.13. Еталон: couple-day-plan-page.tsx на мобілці (≤767px): шапка з
// «Поділитися», стрічка подій, закріплена кнопка «Додати подію», порожній стан.
// «Поділитися» — системне меню з посиланням (у вебі — копіювання в буфер).
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, RefreshControl, Share, StyleSheet, View } from "react-native";
import Animated, { useAnimatedRef, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { BackTitle } from "@/components/cabinet/page-header";
import { emptyEventForm, formFromEvent, removeEvent, saveEvent, type DayPlanForm } from "@/components/day-plan/day-plan";
import { DayPlanFormSheet } from "@/components/day-plan/day-plan-form-sheet";
import { DayPlanTimeline } from "@/components/day-plan/day-plan-timeline";
import { dayPlanKeys } from "@/components/day-plan/query-keys";
import { useSaveDayPlan } from "@/components/day-plan/use-day-plan-mutations";
import { PlusCircleIcon, ShareNodesIcon } from "@/icons/day-plan-icons";
import {
  cloneDefaultDayPlan,
  fetchDayPlan,
  reorderDayPlanEvents,
  sortDayPlanEvents,
  type DayPlanEvent,
} from "@/lib/day-plan";
import { fetchDayPlanShare } from "@/lib/day-plan-share-api";
import { haptics } from "@/lib/haptics";
import { siteUrl } from "@/lib/site-url";
import { toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { PageLoader } from "@/ui/page-loader";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const emptyArt = require("../../../assets/images/day-plan-empty.svg");

const ART = { width: 263, height: 299 }; // .cabinet-day-plan-empty-art: min(279px, 70vw)
const SHARE_HEIGHT = 37; // .cabinet-day-plan-mobile-share
// Нерозривний пробіл: Android при повторній появі кнопки міряв курсив впритул
// і переносив «подію» на невидимий другий рядок.
const ADD_LABEL = "Додати подію";

async function loadEvents() {
  const { events } = await fetchDayPlan();
  return sortDayPlanEvents(events ?? []);
}

export function DayPlanScreen() {
  const query = useQuery({ queryKey: dayPlanKeys.page, queryFn: loadEvents });
  const persist = useSaveDayPlan();

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<DayPlanForm>(emptyEventForm);
  const [deleteTarget, setDeleteTarget] = useState<DayPlanEvent | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [sharing, setSharing] = useState(false);

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(0);
  const max = useSharedValue(0);
  const viewport = useSharedValue(0);
  const content = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
  });

  const events = query.data ?? [];
  const hasPlan = events.length > 0;

  function openAdd() {
    setForm(emptyEventForm());
    setFormOpen(true);
  }

  function openEdit(event: DayPlanEvent) {
    setForm(formFromEvent(event));
    setFormOpen(true);
  }

  function onSave() {
    persist(saveEvent(events, form));
    haptics.success();
    setFormOpen(false);
  }

  function onSeed() {
    persist(cloneDefaultDayPlan());
    haptics.success();
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    persist(removeEvent(events, deleteTarget.id));
    haptics.warning();
    toast.success(`«${deleteTarget.title}» прибрано з плану`);
    setDeleteTarget(null);
  }

  async function share() {
    if (sharing) return;
    setSharing(true);
    try {
      const { token } = await fetchDayPlanShare();
      await Share.share({ message: siteUrl(`/day-plan/shared/${encodeURIComponent(token)}`) });
    } catch (error) {
      haptics.error();
      toast.error(error instanceof Error ? error.message : "Не вдалося поділитися планом дня");
    } finally {
      setSharing(false);
    }
  }

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  if (query.isPending) return <PageLoader label="Завантажуємо план дня…" />;

  const empty = !query.data ? (
    <EmptyState
      title="Проблеми на сервері"
      description={query.error?.message}
      actions={
        <Button tone="ink" size="m" testID="day-plan-retry" onPress={() => void query.refetch()}>
          Спробувати ще
        </Button>
      }
    />
  ) : (
    <EmptyState
      testID="day-plan-empty"
      fill
      style={styles.emptyCard}
      art={<Image source={emptyArt} style={ART} contentFit="contain" accessible={false} />}
      title="Розпочнемо планування весільного дня"
      description="Розплануйте весільний день по годинах і надішліть план підрядникам посиланням — усі знатимуть, що й коли відбувається."
      actions={
        <>
          <Button
            tone="ink"
            size="m"
            fullWidth
            icon={<PlusCircleIcon color={brand.lime} />}
            testID="day-plan-empty-add"
            onPress={openAdd}
          >
            Внести подію
          </Button>
          <Button tone="ghost" size="m" fullWidth testID="day-plan-seed" onPress={onSeed}>
            Створіть готовий список подій
          </Button>
        </>
      }
    />
  );

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe} testID="screen-day-plan">
      <ScreenGlow />
      <View style={styles.header}>
        <BackTitle
          title="План дня"
          end={
            hasPlan ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: sharing }}
                style={({ pressed }) => [styles.share, pressed && styles.sharePressed]}
                hitSlop={spacing.md}
                onPress={() => void share()}
                testID="day-plan-share"
              >
                <ShareNodesIcon />
                <Text variant="buttonS">Поділитися</Text>
              </Pressable>
            ) : null
          }
        />
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onLayout={(event) => {
          viewport.set(event.nativeEvent.layout.height);
          max.set(Math.max(0, content.get() - viewport.get()));
        }}
        onContentSizeChange={(_, height) => {
          content.set(height);
          max.set(Math.max(0, height - viewport.get()));
        }}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={brand.wine}
            colors={[brand.wine]}
          />
        }
        testID="day-plan-list"
      >
        {hasPlan ? (
          <DayPlanTimeline
            events={events}
            scroll={{ ref: scrollRef, offset, max }}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
            onReorder={(from, to) => persist(reorderDayPlanEvents(events, from, to))}
          />
        ) : (
          empty
        )}
      </Animated.ScrollView>

      {hasPlan ? (
        <View style={styles.bar}>
          <Button
            tone="ink"
            size="l"
            fullWidth
            icon={<PlusCircleIcon color={brand.lime} />}
            testID="day-plan-add"
            onPress={openAdd}
          >
            {ADD_LABEL}
          </Button>
        </View>
      ) : null}

      <DayPlanFormSheet
        open={formOpen}
        form={form}
        onChange={setForm}
        onClose={() => setFormOpen(false)}
        onSave={onSave}
      />

      <ConfirmSheet
        open={deleteTarget !== null}
        title="Видалити подію"
        description={
          deleteTarget
            ? `Ви впевнені, що хочете видалити «${deleteTarget.title}»?`
            : "Ви впевнені, що хочете видалити цю подію?"
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  // Картка одразу під шапкою: без marginTop EmptyState, як на «Сайт-запрошенні» (24 pt від заголовка).
  emptyCard: {
    marginTop: 0,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  share: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    height: SHARE_HEIGHT,
    paddingHorizontal: spacing.lx,
    borderWidth: 1,
    borderColor: cabinet.black,
    borderRadius: radii.pill,
    backgroundColor: cabinet.surface,
  },
  sharePressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.x3,
  },
  bar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
});
