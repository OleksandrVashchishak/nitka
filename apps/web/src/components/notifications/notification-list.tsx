"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { KeyboardEvent, MouseEvent } from "react";
import {
  NotificationEmptyIcon,
  NotificationLead,
} from "@/components/notifications/notification-icons";
import type { NotificationsFeed } from "@/hooks/use-notifications-feed";
import {
  formatNotificationTime,
  groupNotifications,
  notificationsEmptyText,
  taskDoneSegments,
  type NotificationAction,
  type NotificationFeedItem,
  type NotificationSegment,
} from "@/lib/notifications-api";

export const NOTIFICATIONS_END_TEXT = "Це всі сповіщення за останні 30 днів";

function Segments({ segments }: { segments: NotificationSegment[] }) {
  return (
    <p className="notif-item__text">
      {segments.map((s, i) =>
        s.bold ? <strong key={i}>{s.text}</strong> : <span key={i}>{s.text}</span>,
      )}
    </p>
  );
}

function stop(event: MouseEvent) {
  event.stopPropagation();
}

function NotificationItem({
  item,
  feed,
  onNavigate,
}: {
  item: NotificationFeedItem;
  feed: NotificationsFeed;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const done = feed.doneTasks[item.id];

  if (done) {
    return (
      <li className="notif-item notif-item--done">
        <NotificationLead kind="done" />
        <div className="notif-item__content">
          <Segments segments={taskDoneSegments(item)} />
          <span className="notif-item__time">Щойно</span>
          {done.phase === "undo" ? (
            <button type="button" className="notif-item__undo" onClick={() => void feed.undoTask(item)}>
              Скасувати
            </button>
          ) : null}
        </div>
        <span className="notif-item__dot" aria-hidden />
      </li>
    );
  }

  function open() {
    feed.markRead(item);
    onNavigate?.();
    router.push(item.href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLLIElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open();
    }
  }

  function onAction(event: MouseEvent, action: NotificationAction) {
    event.stopPropagation();
    if (action.action === "complete_task") {
      void feed.completeTask(item);
      return;
    }
    feed.markRead(item);
    onNavigate?.();
  }

  return (
    <li
      className={item.isRead ? "notif-item" : "notif-item notif-item--unread"}
      role="link"
      tabIndex={0}
      onClick={open}
      onKeyDown={onKeyDown}
    >
      <NotificationLead kind={item.icon} letter={item.iconLetter} />
      <div className="notif-item__content">
        <Segments segments={item.segments} />
        <span className="notif-item__time">{formatNotificationTime(item.updatedAt || item.createdAt)}</span>
        {item.actions.length ? (
          <div className="notif-item__actions" onClick={stop}>
            {item.actions.map((action) => {
              const className = `notif-btn notif-btn--${action.variant}`;
              return action.href && !action.action ? (
                <Link
                  key={action.label}
                  href={action.href}
                  className={className}
                  onClick={(e) => onAction(e, action)}
                >
                  {action.label}
                </Link>
              ) : (
                <button
                  key={action.label}
                  type="button"
                  className={className}
                  disabled={!item.taskId}
                  onClick={(e) => onAction(e, action)}
                >
                  {action.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      <span className="notif-item__dot" aria-hidden />
    </li>
  );
}

export function NotificationSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <ul className="notif-list" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="notif-item notif-item--skeleton">
          <span className="notif-lead notif-skeleton" />
          <div className="notif-item__content">
            <span className="notif-skeleton notif-skeleton--line" />
            <span className="notif-skeleton notif-skeleton--short" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function NotificationEmpty({ partnerGenitive }: { partnerGenitive?: string | null }) {
  return (
    <div className="notif-empty">
      <NotificationEmptyIcon />
      <p className="notif-empty__title">Поки тихо</p>
      <p className="notif-empty__text">{notificationsEmptyText(partnerGenitive)}</p>
    </div>
  );
}

/** Групи «Сьогодні / Раніше» з картками. */
export function NotificationGroups({
  feed,
  onNavigate,
}: {
  feed: NotificationsFeed;
  onNavigate?: () => void;
}) {
  return (
    <>
      {groupNotifications(feed.items).map((group) => (
        <section key={group.key} className="notif-group" aria-label={group.title}>
          <h3 className="notif-group__title">{group.title}</h3>
          <ul className="notif-list">
            {group.items.map((item) => (
              <NotificationItem key={item.id} item={item} feed={feed} onNavigate={onNavigate} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
