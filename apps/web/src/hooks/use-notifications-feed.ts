"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { updateTask } from "@/lib/dashboard-api";
import {
  NOTIFICATION_UNDO_MS,
  NOTIFICATIONS_FIRST_PAGE,
  NOTIFICATIONS_NEXT_PAGE,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  mergeNotificationPages,
  type NotificationFeedItem,
} from "@/lib/notifications-api";

/** Дзвіночок і сторінка сповіщень тримають однаковий лічильник. */
export const NOTIFICATIONS_UNREAD_EVENT = "fata:notifications-unread";

export function publishUnreadCount(count: number) {
  window.dispatchEvent(new CustomEvent<number>(NOTIFICATIONS_UNREAD_EVENT, { detail: count }));
}

/** Завдання з «Вже зроблено»: `undo` — ще можна скасувати, `done` — лише підтвердження. */
export type TaskDoneState = { phase: "undo" | "done"; at: string };

type Status = "idle" | "loading" | "ready" | "error";

export function useNotificationsFeed() {
  const [items, setItems] = useState<NotificationFeedItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [loadingMore, setLoadingMore] = useState(false);
  const [doneTasks, setDoneTasks] = useState<Record<string, TaskDoneState>>({});
  const timers = useRef(new Map<string, number>());
  const loadingMoreRef = useRef(false);

  const applyUnread = useCallback((count: number) => {
    setUnreadCount(count);
    publishUnreadCount(count);
  }, []);

  const load = useCallback(async () => {
    setStatus((s) => (s === "ready" ? s : "loading"));
    try {
      const page = await listNotifications(0, NOTIFICATIONS_FIRST_PAGE);
      setItems(page.items);
      setHasMore(page.hasMore);
      applyUnread(page.unreadCount);
      setDoneTasks({});
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [applyUnread]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const page = await listNotifications(items.length, NOTIFICATIONS_NEXT_PAGE);
      setItems((current) => mergeNotificationPages(current, page.items));
      setHasMore(page.hasMore);
      applyUnread(page.unreadCount);
    } catch {
      /* кнопка лишається — можна спробувати ще */
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [applyUnread, hasMore, items.length]);

  const markRead = useCallback(
    (item: NotificationFeedItem) => {
      if (item.isRead) return;
      setItems((current) => current.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
      applyUnread(Math.max(0, unreadCount - 1));
      void markNotificationRead(item.id)
        .then((res) => applyUnread(res.unreadCount))
        .catch(() => undefined);
    },
    [applyUnread, unreadCount],
  );

  const markAllRead = useCallback(async () => {
    setItems((current) => current.map((x) => ({ ...x, isRead: true })));
    applyUnread(0);
    try {
      await markAllNotificationsRead();
    } catch {
      void load();
    }
  }, [applyUnread, load]);

  const clearTimer = (id: string) => {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  };

  const completeTask = useCallback(
    async (item: NotificationFeedItem) => {
      if (!item.taskId) return;
      setDoneTasks((s) => ({ ...s, [item.id]: { phase: "undo", at: new Date().toISOString() } }));
      try {
        // Спершу завдання: API прибирає з фіду лише непрочитані нагадування про нього.
        await updateTask(item.taskId, { status: "DONE" });
        markRead(item);
      } catch {
        clearTimer(item.id);
        setDoneTasks((s) => {
          const next = { ...s };
          delete next[item.id];
          return next;
        });
        return;
      }
      clearTimer(item.id);
      timers.current.set(
        item.id,
        window.setTimeout(() => {
          timers.current.delete(item.id);
          setDoneTasks((s) => (s[item.id] ? { ...s, [item.id]: { ...s[item.id], phase: "done" } } : s));
        }, NOTIFICATION_UNDO_MS),
      );
    },
    [markRead],
  );

  const undoTask = useCallback(async (item: NotificationFeedItem) => {
    if (!item.taskId) return;
    clearTimer(item.id);
    setDoneTasks((s) => {
      const next = { ...s };
      delete next[item.id];
      return next;
    });
    try {
      await updateTask(item.taskId, { status: "TODO" });
    } catch {
      setDoneTasks((s) => ({ ...s, [item.id]: { phase: "done", at: new Date().toISOString() } }));
    }
  }, []);

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) window.clearTimeout(timer);
      map.clear();
    };
  }, []);

  return {
    items,
    hasMore,
    unreadCount,
    status,
    loadingMore,
    doneTasks,
    load,
    loadMore,
    markRead,
    markAllRead,
    completeTask,
    undoTask,
  };
}

export type NotificationsFeed = ReturnType<typeof useNotificationsFeed>;
