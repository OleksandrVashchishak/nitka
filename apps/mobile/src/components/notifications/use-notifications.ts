// Дані сповіщень (hooks/use-notifications-feed.ts вебу, але на TanStack Query):
// лічильник для дзвіночка, фід сторінками 5 + 10, прочитання й «Вже зроблено» зі «Скасувати».
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { overviewKeys } from "@/components/overview/query-keys";
import { updateTask } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import {
  NOTIFICATION_UNDO_MS,
  NOTIFICATIONS_FIRST_PAGE,
  NOTIFICATIONS_NEXT_PAGE,
  getUnreadNotificationsCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  mergeNotificationPages,
  type NotificationFeedItem,
  type NotificationsPage,
} from "@/lib/notifications-api";

export const notificationsKeys = {
  all: ["notifications"] as const,
  unread: ["notifications", "unread"] as const,
  feed: ["notifications", "feed"] as const,
};

type Feed = InfiniteData<NotificationsPage, number>;

export function useUnreadNotifications() {
  const query = useQuery({
    queryKey: notificationsKeys.unread,
    queryFn: async () => (await getUnreadNotificationsCount()).unreadCount,
  });
  return query.data ?? 0;
}

/** Завдання з «Вже зроблено»: `undo` — ще можна скасувати, `done` — лише підтвердження. */
export type TaskDoneState = { phase: "undo" | "done" };

export function useNotificationsFeed() {
  const queryClient = useQueryClient();
  const [doneTasks, setDoneTasks] = useState<Record<string, TaskDoneState>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const query = useInfiniteQuery({
    queryKey: notificationsKeys.feed,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const page = await listNotifications(
        pageParam,
        pageParam === 0 ? NOTIFICATIONS_FIRST_PAGE : NOTIFICATIONS_NEXT_PAGE,
      );
      queryClient.setQueryData(notificationsKeys.unread, page.unreadCount);
      return page;
    },
    getNextPageParam: (last, pages) =>
      last.hasMore ? pages.reduce((n, page) => n + page.items.length, 0) : undefined,
  });

  const items = useMemo(
    () =>
      (query.data?.pages ?? []).reduce<NotificationFeedItem[]>(
        (all, page) => mergeNotificationPages(all, page.items),
        [],
      ),
    [query.data],
  );

  const setUnread = useCallback(
    (update: (n: number) => number) =>
      queryClient.setQueryData<number>(notificationsKeys.unread, (n) => Math.max(0, update(n ?? 0))),
    [queryClient],
  );

  const patchItems = useCallback(
    (fn: (item: NotificationFeedItem) => NotificationFeedItem) =>
      queryClient.setQueryData<Feed>(notificationsKeys.feed, (prev) =>
        prev ? { ...prev, pages: prev.pages.map((p) => ({ ...p, items: p.items.map(fn) })) } : prev,
      ),
    [queryClient],
  );

  const markRead = useCallback(
    (item: NotificationFeedItem) => {
      if (item.isRead) return;
      patchItems((x) => (x.id === item.id ? { ...x, isRead: true } : x));
      setUnread((n) => n - 1);
      void markNotificationRead(item.id)
        .then((res) => queryClient.setQueryData(notificationsKeys.unread, res.unreadCount))
        .catch(() => undefined);
    },
    [patchItems, queryClient, setUnread],
  );

  const markAllRead = useCallback(async () => {
    patchItems((x) => ({ ...x, isRead: true }));
    setUnread(() => 0);
    try {
      await markAllNotificationsRead();
    } catch {
      void queryClient.invalidateQueries({ queryKey: notificationsKeys.all });
    }
  }, [patchItems, queryClient, setUnread]);

  const clearTimer = (id: string) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  };

  const forget = (id: string) =>
    setDoneTasks((s) => {
      const next = { ...s };
      delete next[id];
      return next;
    });

  const tasksChanged = useCallback(
    () => void queryClient.invalidateQueries({ queryKey: overviewKeys.wedding }),
    [queryClient],
  );

  const completeTask = useCallback(
    async (item: NotificationFeedItem) => {
      if (!item.taskId) return;
      setDoneTasks((s) => ({ ...s, [item.id]: { phase: "undo" } }));
      try {
        // Спершу завдання: API прибирає з фіду лише непрочитані нагадування про нього.
        await updateTask(item.taskId, { status: "DONE" });
      } catch {
        haptics.error();
        forget(item.id);
        return;
      }
      haptics.success();
      markRead(item);
      tasksChanged();
      clearTimer(item.id);
      timers.current.set(
        item.id,
        setTimeout(() => {
          timers.current.delete(item.id);
          setDoneTasks((s) => (s[item.id] ? { ...s, [item.id]: { phase: "done" } } : s));
        }, NOTIFICATION_UNDO_MS),
      );
    },
    [markRead, tasksChanged],
  );

  const undoTask = useCallback(
    async (item: NotificationFeedItem) => {
      if (!item.taskId) return;
      clearTimer(item.id);
      forget(item.id);
      try {
        await updateTask(item.taskId, { status: "TODO" });
        tasksChanged();
      } catch {
        haptics.error();
        setDoneTasks((s) => ({ ...s, [item.id]: { phase: "done" } }));
      }
    },
    [tasksChanged],
  );

  /** Pull-to-refresh: з першої сторінки, підтвердження «Готово!» зникають. */
  const refresh = useCallback(async () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
    setDoneTasks({});
    queryClient.setQueryData<Feed>(notificationsKeys.feed, (prev) =>
      prev ? { pages: prev.pages.slice(0, 1), pageParams: prev.pageParams.slice(0, 1) } : prev,
    );
    await query.refetch();
  }, [query, queryClient]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) clearTimeout(timer);
      map.clear();
    };
  }, []);

  return {
    items,
    query,
    doneTasks,
    refresh,
    markRead,
    markAllRead,
    completeTask,
    undoTask,
  };
}

export type NotificationsFeed = ReturnType<typeof useNotificationsFeed>;
