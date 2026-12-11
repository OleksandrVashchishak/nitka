// Огляд (таб). Еталон — apps/web/src/components/couple-dashboard.tsx: стани завантаження,
// помилки й порожнього кабінету, далі — вигляд до або після весілля за датою.
// Крок 2.2 розбито (PLAN.md): 2.2a — контейнер і після весілля, 2.2b — до весілля, 2.2c — задачі.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { useScrollToTop } from "expo-router";
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { FeedbackPromptCard } from "@/components/feedback/feedback-prompt-card";
import { useFeedbackPrompt } from "@/components/feedback/use-feedback-prompt";
import { coupleNames, daysUntil } from "@/components/overview/overview";
import { PostWeddingOverview } from "@/components/overview/post-wedding-overview";
import { PreWeddingOverview } from "@/components/overview/pre-wedding-overview";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { notificationsKeys } from "@/components/notifications/use-notifications";
import { overviewKeys } from "@/components/overview/query-keys";
import { BrandLogo } from "@/icons/brand-logo";
import { useAuthStore } from "@/lib/auth-store";
import { getMyWedding } from "@/lib/dashboard-api";
import { knownWeddingDate } from "@/lib/wedding-date";
import { brand, cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ScreenSkeleton } from "@/ui/skeleton";
import { ScreenGlow } from "@/ui/screen-glow";

// .cabinet-mobile-brand img: 130×27; дзвіночок 20×22.
const LOGO_WIDTH = 130;
const LOGO_HEIGHT = 27;
const BELL_WIDTH = 20;
/** Під полем коментаря ще кнопка «Надіслати» (36) і низ картки */
const KEYBOARD_GAP = 80;

export function OverviewScreen() {
  // Повторний тап по активному табу — Огляд нагору.
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  useScrollToTop(scrollRef);
  const userName = useAuthStore((state) => state.user?.name ?? "");
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const wedding = useQuery({ queryKey: overviewKeys.wedding, queryFn: getMyWedding });
  const feedback = useFeedbackPrompt();

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all(
        [...Object.values(overviewKeys), notificationsKeys.unread].map((queryKey) =>
          queryClient.refetchQueries({ queryKey, type: "active" }),
        ),
      );
    } finally {
      setRefreshing(false);
    }
  }

  if (wedding.isPending) {
    return (
      <Shell>
        <ScreenSkeleton variant="cards" label="Завантажуємо кабінет…" bare />
      </Shell>
    );
  }

  if (wedding.isError) {
    return (
      <Shell>
        <View style={styles.state}>
          <EmptyState
            testID="overview-error"
            title="Проблеми на сервері"
            description="Зараз кабінет недоступний. Почекай трохи і спробуй ще раз."
            actions={
              <Button tone="ink" size="m" testID="overview-retry" onPress={() => void wedding.refetch()}>
                Спробувати ще
              </Button>
            }
          />
        </View>
      </Shell>
    );
  }

  if (!wedding.data) {
    return (
      <Shell>
        <View style={styles.state}>
          <EmptyState
            testID="overview-empty"
            title="Кабінет ще порожній"
            description="Як тільки зʼявиться весілля — тут відкриється огляд."
            actions={
              <Button tone="ink" size="m" onPress={() => void wedding.refetch()}>
                Оновити
              </Button>
            }
          />
        </View>
      </Shell>
    );
  }

  const names = coupleNames(wedding.data, userName);
  const weddingDate = knownWeddingDate(wedding.data);
  const daysLeft = weddingDate ? daysUntil(weddingDate) : null;
  const isPost = daysLeft !== null && daysLeft < 0;

  return (
    <Shell post={isPost}>
      {/* Поле коментаря в картці відгуку: Огляд підтягується, щоб над клавіатурою було видно і поле, і «Надіслати». */}
      <KeyboardAwareScrollView
        ref={scrollRef}
        bottomOffset={KEYBOARD_GAP}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[brand.wine]} tintColor={brand.wine} />}
        testID="overview-scroll"
      >
        <View style={styles.top}>
          <BrandLogo width={LOGO_WIDTH} height={LOGO_HEIGHT} />
          <NotificationBell size={BELL_WIDTH} />
        </View>
        {isPost ? (
          <PostWeddingOverview wedding={wedding.data} {...names} />
        ) : (
          <PreWeddingOverview
            wedding={wedding.data}
            greetingName={names.partnerOneFirst || "там"}
            partnerName={names.partnerTwoFirst}
            daysLeft={daysLeft}
            feedback={
              feedback.visible ? (
                <FeedbackPromptCard
                  wedding={wedding.data}
                  onDismiss={feedback.dismiss}
                  onRated={feedback.complete}
                  onDone={feedback.hide}
                />
              ) : null
            }
          />
        )}
      </KeyboardAwareScrollView>
    </Shell>
  );
}

function Shell({ children, post = false }: { children: ReactNode; post?: boolean }) {
  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, post && styles.post]} testID="screen-overview">
      <ScreenGlow edge={post ? cabinet.surface : cabinet.background} />
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  /** після весілля — білий екран (і білий фон ілюстрації) з тим самим червоним сяйвом */
  post: {
    backgroundColor: cabinet.surface,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.x3,
  },
  /* лого стоїть на тому ж лівому краї (16), що й привітання під ним */
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  state: {
    padding: spacing.xl,
  },
});
