"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { usePartnerGenitive } from "@/components/cabinet-notifications";
import { CabinetBackTitle } from "@/components/cabinet-back-title";
import {
  NotificationEmpty,
  NotificationGroups,
  NotificationSkeleton,
  NOTIFICATIONS_END_TEXT,
} from "@/components/notifications/notification-list";
import { RequireAuth } from "@/components/require-auth";
import { Spinner } from "@/components/ui-loader";
import { useNotificationsFeed } from "@/hooks/use-notifications-feed";
import "@/styles/cabinet/notifications.scss";

/** Окремий екран сповіщень (мобільний адаптив): довантаження при скролі замість «Показати більше». */
function NotificationsInner() {
  const router = useRouter();
  const feed = useNotificationsFeed();
  const { load, loadMore, hasMore, status } = feed;
  const sentinelRef = useRef<HTMLDivElement>(null);
  const isEmpty = status === "ready" && feed.items.length === 0;
  const partnerGenitive = usePartnerGenitive(isEmpty);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || status !== "ready" || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [status, hasMore, loadMore]);

  function onBack() {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard");
  }

  return (
    <div className="notif-page">
      <div className="notif-page__head">
        <CabinetBackTitle
          className="notif-page__title"
          title="Сповіщення"
          onBack={onBack}
          end={
            feed.unreadCount > 0 ? (
              <button type="button" className="notif-link" onClick={() => void feed.markAllRead()}>
                Прочитати всі
              </button>
            ) : null
          }
        />
      </div>

      {status === "loading" || status === "idle" ? (
        <NotificationSkeleton rows={5} />
      ) : status === "error" ? (
        <div className="notif-empty">
          <p className="notif-empty__text">Не вдалося завантажити сповіщення</p>
          <button type="button" className="notif-link" onClick={() => void load()}>
            Спробувати ще
          </button>
        </div>
      ) : isEmpty ? (
        <NotificationEmpty partnerGenitive={partnerGenitive} />
      ) : (
        <>
          <NotificationGroups feed={feed} />
          {hasMore ? (
            <>
              <div ref={sentinelRef} className="notif-page__sentinel" />
              <div className="notif-page__loading">
                <Spinner className="size-3.5" />
                Завантажуємо ще…
              </div>
            </>
          ) : (
            <p className="notif-end">{NOTIFICATIONS_END_TEXT}</p>
          )}
        </>
      )}
    </div>
  );
}

export function NotificationsPage() {
  return (
    <RequireAuth roles={["COUPLE"]}>
      <NotificationsInner />
    </RequireAuth>
  );
}
