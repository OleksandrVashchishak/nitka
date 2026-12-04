// Сповіщення — окремий екран native stack по тапу на дзвіночок Огляду (Figma «Notifications (new)»,
// «6 · Мобільний»; у вебі — /notifications на мобільному адаптиві). Ті самі картки й кнопки, що в
// дропдауні десктопу; замість «Показати більше» — довантаження при скролі, у кінці — «Це всі
// сповіщення за останні 30 днів». Від вебу: pull-to-refresh (мобільний патерн).
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackTitle } from "@/components/cabinet/page-header";
import { NotificationCard, NotificationSkeletonRow } from "@/components/notifications/notification-card";
import { notificationRoute } from "@/components/notifications/notification-route";
import {
  notificationsKeys,
  useNotificationsFeed,
  useUnreadNotifications,
} from "@/components/notifications/use-notifications";
import { NotificationsEmptyIcon } from "@/icons/notification-icons";
import {
  getNotificationPrefs,
  groupNotifications,
  notificationsEmptyText,
  type NotificationFeedItem,
} from "@/lib/notifications-api";
import { uaNameGenitive } from "@/lib/ua-name-case";
import { brand, cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const END_TEXT = "Це всі сповіщення за останні 30 днів";
const TAB_ROUTES = new Set<string>(["/", "/checklist", "/guests", "/budget"]);

type Row =
  | { kind: "group"; key: string; title: string }
  | { kind: "item"; key: string; item: NotificationFeedItem };

function open(href: string) {
  const route = notificationRoute(href);
  // Таби лежать під стеком: повертаємось до них, а не кладемо ще один екран зверху
  if (TAB_ROUTES.has(String(route))) router.dismissTo(route as Href);
  else router.push(route);
}

function LinkButton({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={spacing.md} onPress={onPress} testID={testID}>
      <Text variant="notifButton" color={cabinet.link} style={styles.underline}>
        {label}
      </Text>
    </Pressable>
  );
}

export function NotificationsScreen() {
  const feed = useNotificationsFeed();
  const { query, items } = feed;
  const isEmpty = query.isSuccess && items.length === 0;

  const prefs = useQuery({
    queryKey: [...notificationsKeys.all, "prefs"],
    queryFn: getNotificationPrefs,
    enabled: isEmpty,
  });
  const partnerName = prefs.data?.partnerName;

  const rows = useMemo<Row[]>(
    () =>
      groupNotifications(items).flatMap((group) => [
        { kind: "group" as const, key: `g-${group.key}`, title: group.title },
        ...group.items.map((item) => ({ kind: "item" as const, key: item.id, item })),
      ]),
    [items],
  );

  const unread = useUnreadNotifications() > 0;

  let body;
  if (query.isPending) {
    body = (
      <View>
        {Array.from({ length: 5 }, (_, i) => (
          <NotificationSkeletonRow key={i} />
        ))}
      </View>
    );
  } else if (query.isError) {
    body = (
      <View style={styles.state} testID="notifications-error">
        <Text variant="small" color={cabinet.notifMuted} style={styles.center}>
          Не вдалося завантажити сповіщення
        </Text>
        <LinkButton label="Спробувати ще" onPress={() => void query.refetch()} />
      </View>
    );
  } else if (isEmpty) {
    body = (
      <View style={styles.state} testID="notifications-empty">
        <NotificationsEmptyIcon />
        <Text variant="notifEmptyTitle">Поки тихо</Text>
        <Text variant="small" color={cabinet.notifMuted} style={styles.center}>
          {notificationsEmptyText(partnerName ? uaNameGenitive(partnerName) : null)}
        </Text>
      </View>
    );
  } else {
    body = (
      <FlashList
        data={rows}
        keyExtractor={(row) => row.key}
        getItemType={(row) => row.kind}
        renderItem={({ item: row }) =>
          row.kind === "group" ? (
            <Text variant="notifGroup" color={cabinet.notifMuted} style={styles.group}>
              {row.title.toUpperCase()}
            </Text>
          ) : (
            <NotificationCard item={row.item} feed={feed} onOpen={open} />
          )
        }
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => void feed.refresh()}
            colors={[brand.wine]}
            tintColor={brand.wine}
          />
        }
        ListFooterComponent={
          query.hasNextPage ? (
            <View style={styles.footer} testID="notifications-loading-more">
              <ActivityIndicator size="small" color={cabinet.notifMuted} />
              <Text variant="notifTime" color={cabinet.notifMuted}>
                Завантажуємо ще…
              </Text>
            </View>
          ) : (
            <Text variant="notifTime" color={cabinet.notifMuted} style={styles.end} testID="notifications-end">
              {END_TEXT}
            </Text>
          )
        }
        contentContainerStyle={styles.list}
        testID="notifications-list"
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-notifications">
      <View style={styles.header}>
        <BackTitle
          title="Сповіщення"
          end={
            unread ? (
              <LinkButton label="Прочитати всі" testID="notifications-read-all" onPress={() => void feed.markAllRead()} />
            ) : null
          }
        />
      </View>
      <View style={styles.flex}>{body}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.surface,
  },
  header: {
    paddingLeft: spacing.lg,
    paddingRight: spacing.x3,
  },
  flex: {
    flex: 1,
  },
  list: {
    paddingBottom: spacing.x3,
  },
  group: {
    paddingHorizontal: spacing.x3,
    paddingTop: spacing.lx,
    paddingBottom: spacing.sm,
  },
  state: {
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.x6,
    paddingTop: spacing.x6,
  },
  center: {
    textAlign: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  end: {
    textAlign: "center",
    paddingVertical: spacing.xl,
  },
  underline: {
    textDecorationLine: "underline",
  },
});
