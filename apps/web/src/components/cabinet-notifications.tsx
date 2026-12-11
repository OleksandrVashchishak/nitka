"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  NotificationEmpty,
  NotificationGroups,
  NotificationSkeleton,
  NOTIFICATIONS_END_TEXT,
} from "@/components/notifications/notification-list";
import { NotificationSettingsIcon } from "@/components/notifications/notification-icons";
import {
  NOTIFICATIONS_UNREAD_EVENT,
  useNotificationsFeed,
} from "@/hooks/use-notifications-feed";
import { usePresence } from "@/hooks/use-presence";
import { useStaggerOnce } from "@/hooks/use-stagger-once";
import {
  bellBadgeText,
  getNotificationPrefs,
  getUnreadNotificationsCount,
  newNotificationsLabel,
} from "@/lib/notifications-api";
import { uaNameGenitive } from "@/lib/ua-name-case";
import "@/styles/cabinet/notifications.scss";

export const NOTIFICATIONS_SETTINGS_HREF = "/settings?tab=notifications";
const MOBILE_QUERY = "(max-width: 767px)";

/** Лічильник непрочитаних для дзвіночка: при монтуванні, поверненні у вкладку і з подій фіду. */
export function useUnreadNotifications() {
  return useUnreadNotificationsState().count;
}

/** Те саме + чи вже прийшла перша відповідь (щоб не «дзвонити» на завантаженні). */
function useUnreadNotificationsState() {
  const [count, setCount] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      void getUnreadNotificationsCount()
        .then((res) => {
          if (cancelled) return;
          setCount(res.unreadCount);
          setLoaded(true);
        })
        .catch(() => undefined);
    };
    const onEvent = (event: Event) => setCount((event as CustomEvent<number>).detail);
    refresh();
    window.addEventListener(NOTIFICATIONS_UNREAD_EVENT, onEvent);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener(NOTIFICATIONS_UNREAD_EVENT, onEvent);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return { count, loaded };
}

const BELL_RING_MS = 700;

/** Дзвіночок гойдається один раз, коли непрочитаних стало більше (не на завантаженні). */
function useBellRing(count: number, loaded: boolean) {
  const [ringing, setRinging] = useState(false);
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    if (!loaded) return;
    const prev = prevRef.current;
    prevRef.current = count;
    if (prev === null || count <= prev) return;
    setRinging(true);
    const timer = window.setTimeout(() => setRinging(false), BELL_RING_MS);
    return () => window.clearTimeout(timer);
  }, [count, loaded]);

  return ringing;
}

/** Імʼя партнера в родовому для порожнього стану (лише коли список порожній). */
export function usePartnerGenitive(enabled: boolean) {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled || name) return;
    let cancelled = false;
    void getNotificationPrefs()
      .then((prefs) => {
        if (!cancelled && prefs.partnerName) setName(uaNameGenitive(prefs.partnerName));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, name]);
  return name;
}

export function CabinetNotificationsBell() {
  const router = useRouter();
  const staggerRef = useStaggerOnce();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { count: unread, loaded: unreadLoaded } = useUnreadNotificationsState();
  const ringing = useBellRing(unread, unreadLoaded);
  const { mounted: dropdownMounted, closing: dropdownClosing } = usePresence(open);
  const feed = useNotificationsFeed();
  const { load } = feed;
  const isEmpty = feed.status === "ready" && feed.items.length === 0;
  const partnerGenitive = usePartnerGenitive(open && isEmpty);
  const badge = bellBadgeText(unread);

  useEffect(() => {
    if (!open) return;
    setExpanded(false);
    void load();
  }, [open, load]);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function onBellClick() {
    if (window.matchMedia(MOBILE_QUERY).matches) {
      router.push("/notifications");
      return;
    }
    setOpen((value) => !value);
  }

  function onShowMore() {
    setExpanded(true);
    void feed.loadMore();
  }

  const close = () => setOpen(false);

  return (
    <div className="cabinet-notify-wrap" ref={wrapRef}>
      <button
        type="button"
        className={ringing ? "cabinet-bell is-ringing" : "cabinet-bell"}
        aria-label={unread > 0 ? `Сповіщення: ${newNotificationsLabel(unread)}` : "Сповіщення"}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={onBellClick}
      >
        <svg className="cabinet-bell-icon" viewBox="0 0 20 22" fill="none" aria-hidden>
          <path
            d="M11.48 19.75C11.3023 20.1149 11.0292 20.4212 10.6873 20.6307C10.3454 20.8403 9.9507 20.9443 9.5513 20.9303C9.152 20.9163 8.7655 20.785 8.4388 20.5522C8.1121 20.3194 7.8598 19.9949 7.71 19.62M15.75 6.75C15.75 5.1587 15.1179 3.63258 13.9926 2.50736C12.8674 1.38214 11.3413 0.75 9.75 0.75C8.1587 0.75 6.63258 1.38214 5.50736 2.50736C4.38214 3.63258 3.75 5.1587 3.75 6.75C3.75 13.75 0.75 15.75 0.75 15.75H18.75C18.75 15.75 15.75 13.75 15.75 6.75Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {badge ? <span className="cabinet-bell-badge">{badge}</span> : null}
      </button>

      {dropdownMounted ? (
        <div
          className={[
            "notif-dropdown",
            expanded ? "notif-dropdown--expanded" : "",
            dropdownClosing ? "motion-closing" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          role="dialog"
          aria-label="Сповіщення"
        >
          <span className="notif-dropdown__arrow" aria-hidden />
          <div className="notif-head">
            <h2 className="notif-head__title">Сповіщення</h2>
            {feed.unreadCount > 0 ? (
              <span className="notif-head__badge">{newNotificationsLabel(feed.unreadCount)}</span>
            ) : null}
            <span className="notif-head__spacer" />
            {feed.unreadCount > 0 ? (
              <button type="button" className="notif-link" onClick={() => void feed.markAllRead()}>
                Прочитати всі
              </button>
            ) : null}
            <Link
              href={NOTIFICATIONS_SETTINGS_HREF}
              className="notif-head__settings"
              aria-label="Налаштування сповіщень"
              onClick={close}
            >
              <NotificationSettingsIcon />
            </Link>
          </div>

          <div className="notif-dropdown__body" ref={staggerRef}>
            {feed.status === "loading" || feed.status === "idle" ? (
              <NotificationSkeleton />
            ) : feed.status === "error" ? (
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
                <NotificationGroups feed={feed} onNavigate={close} />
                {feed.loadingMore ? <NotificationSkeleton /> : null}
                {!feed.hasMore && !feed.loadingMore ? (
                  <p className="notif-end">{NOTIFICATIONS_END_TEXT}</p>
                ) : null}
              </>
            )}
          </div>

          {feed.status === "ready" && feed.hasMore && !feed.loadingMore ? (
            <div className="notif-dropdown__footer">
              <button type="button" className="notif-link notif-link--more" onClick={onShowMore}>
                {expanded ? "Показати ще" : "Показати більше"}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
