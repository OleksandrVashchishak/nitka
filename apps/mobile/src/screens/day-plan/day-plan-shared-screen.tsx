// Спільний план дня за посиланням (крок 4.5c): fatastudio://day-plan/shared/<token>
// (після кроку 0.7 — і https://fata.studio/day-plan/shared/<token>). Еталон —
// apps/web/src/components/day-plan/day-plan-shared-page.tsx і .cabinet-day-plan-shared (мобільна верстка).
// Переглядати може будь-хто з посиланням; редагувати — той, кому дали доступ «Може редагувати».
import { useMutation } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedRef, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { emptyEventForm, formFromEvent, removeEvent, saveEvent, type DayPlanForm } from "@/components/day-plan/day-plan";
import { DayPlanFormSheet } from "@/components/day-plan/day-plan-form-sheet";
import { DayPlanTimeline } from "@/components/day-plan/day-plan-timeline";
import { PlusCircleIcon } from "@/icons/day-plan-icons";
import { BrandLogo } from "@/icons/brand-logo";
import { useAuthStore } from "@/lib/auth-store";
import { formatDayPlanDate, reorderDayPlanEvents, sortDayPlanEvents, type DayPlanEvent } from "@/lib/day-plan";
import { fetchDayPlanPublic, fetchDayPlanSharedAccess, persistDayPlanByShareToken } from "@/lib/day-plan-share-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { PageLoader } from "@/ui/page-loader";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

const HIT_SLOP = 12;

type SharedPlan = {
  coupleLabel: string;
  dateLabel: string;
  canEdit: boolean;
};

export function DayPlanSharedScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const token = params.token ?? "";
  // Нове посилання поверх відкритого екрана — інший план з нуля.
  return <DayPlanShared key={token} token={token} />;
}

function DayPlanShared({ token }: { token: string }) {
  const signedIn = useAuthStore((state) => state.user !== null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<SharedPlan | null>(null);
  const [events, setEvents] = useState<DayPlanEvent[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<DayPlanForm>(emptyEventForm);
  const [deleteTarget, setDeleteTarget] = useState<DayPlanEvent | null>(null);

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(0);
  const max = useSharedValue(0);
  const viewport = useSharedValue(0);
  const content = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
  });

  // Записи йдуть по черзі, як і на сторінці «План дня»; кожен — увесь план.
  const save = useMutation({
    scope: { id: "day-plan-shared" },
    mutationFn: (next: DayPlanEvent[]) => persistDayPlanByShareToken(token, next),
    onError: (err) => {
      haptics.error();
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти зміни");
    },
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchDayPlanPublic(token);
        const partners = [data.partnerOneName, data.partnerTwoName].map((n) => n.trim()).filter(Boolean);
        let canEdit = false;
        if (signedIn) {
          try {
            const access = await fetchDayPlanSharedAccess(token);
            canEdit = Boolean(access?.canEdit);
          } catch {
            canEdit = false;
          }
        }
        if (cancelled) return;
        setEvents(sortDayPlanEvents(data.events));
        setPlan({
          coupleLabel: partners.length ? partners.join(" & ") : "План дня",
          dateLabel: formatDayPlanDate(data.date),
          canEdit,
        });
        setError(null);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Посилання недійсне");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, signedIn]);

  function persist(next: DayPlanEvent[]) {
    const sorted = sortDayPlanEvents(next);
    setEvents(sorted);
    save.mutate(sorted);
  }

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
    if (form.editingId) toast.success("Збережено", "Подію оновлено");
    else toast.success("Додано", "Подію додано до плану");
    setFormOpen(false);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    persist(removeEvent(events, deleteTarget.id));
    haptics.warning();
    toast.success("Видалено", `«${deleteTarget.title}» прибрано з плану`);
    setDeleteTarget(null);
  }

  function toHome() {
    router.replace("/");
  }

  if (loading) return <PageLoader label="Завантажуємо план дня…" />;

  const logo = (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="fata.studio"
      hitSlop={HIT_SLOP}
      style={styles.brand}
      onPress={toHome}
    >
      <BrandLogo />
    </Pressable>
  );

  if (error || !plan) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe} testID="day-plan-shared-invalid">
        <View style={styles.content}>
          {logo}
          <Text variant="sharedTitle" accessibilityRole="header">
            Посилання недійсне
          </Text>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            accessibilityRole="link"
            hitSlop={HIT_SLOP}
            style={styles.home}
            onPress={toHome}
            testID="day-plan-shared-home"
          >
            <Text style={styles.underline}>На головну</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const { canEdit } = plan;

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe} testID="day-plan-shared-screen">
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
      >
        {logo}
        <View style={styles.head}>
          <View>
            <Text variant="sharedEyebrow" color={cabinet.dayPlanSharedEyebrow} style={styles.uppercase}>
              План весільного дня
            </Text>
            <Text variant="sharedTitle" accessibilityRole="header" style={styles.title}>
              {plan.coupleLabel}
            </Text>
            <Text variant="dayPlanDate">{plan.dateLabel}</Text>
          </View>
          {canEdit ? (
            <View style={styles.addWrap}>
              <Button
                tone="black"
                size="m"
                icon={<PlusCircleIcon color={cabinet.surface} />}
                testID="day-plan-shared-add"
                onPress={openAdd}
              >
                Додати подію
              </Button>
            </View>
          ) : null}
        </View>

        {events.length ? (
          <DayPlanTimeline
            events={events}
            scroll={{ ref: scrollRef, offset, max }}
            readOnly={!canEdit}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
            onReorder={(from, to) => persist(reorderDayPlanEvents(events, from, to))}
          />
        ) : (
          <EmptyState
            testID="day-plan-shared-empty"
            title="Поки що порожньо"
            description="Подій у плані дня ще немає."
            actions={
              canEdit ? (
                <Button tone="ink" size="m" testID="day-plan-shared-empty-add" onPress={openAdd}>
                  Додати подію
                </Button>
              ) : undefined
            }
          />
        )}
      </Animated.ScrollView>

      {canEdit ? (
        <>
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
        </>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.dayPlanSharedBg,
  },
  // .cabinet-day-plan-shared на мобілці: 24px 16px 48px
  content: {
    flexGrow: 1,
    paddingTop: spacing.x3,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x7,
  },
  brand: {
    alignSelf: "flex-start",
    marginBottom: spacing.x4,
  },
  // На мобілці шапка — стовпчиком
  head: {
    gap: spacing.xl,
    marginBottom: spacing.x4,
  },
  uppercase: {
    textTransform: "uppercase",
  },
  title: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  addWrap: {
    alignSelf: "flex-start",
  },
  errorText: {
    marginTop: spacing.lg,
  },
  home: {
    alignSelf: "flex-start",
    marginTop: spacing.x3,
  },
  underline: {
    textDecorationLine: "underline",
  },
});
