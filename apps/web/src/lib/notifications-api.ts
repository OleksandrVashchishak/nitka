import { apiFetch } from "@/lib/client-api";

/**
 * Сповіщення кабінету (дзвіночок і мобільний екран). Тексти, іконки й кнопки рендерить API
 * (`apps/api/src/notifications/notification-catalog.ts`), тут — лише запити й чисті хелпери.
 * Файл імпортує мобілка: без DOM і `next/*`.
 */

export type NotificationSegment = { text: string; bold?: boolean };

export type NotificationIcon =
  | "partner"
  | "partner_muted"
  | "deadline"
  | "overdue"
  | "digest"
  | "guests"
  | "seating"
  | "site"
  | "dayplan"
  | "countdown"
  | "progress"
  | "tip"
  | "setup";

export type NotificationAction = {
  label: string;
  variant: "primary" | "secondary";
  href?: string;
  /** Дія без переходу: позначити завдання виконаним. */
  action?: "complete_task";
};

export type NotificationFeedItem = {
  id: string;
  type: string;
  segments: NotificationSegment[];
  icon: NotificationIcon;
  iconLetter?: string;
  href: string;
  actions: NotificationAction[];
  createdAt: string;
  updatedAt: string;
  isRead: boolean;
  taskId?: string;
};

export type NotificationsPage = {
  items: NotificationFeedItem[];
  unreadCount: number;
  hasMore: boolean;
};

/** Перша сторінка — 5, далі по 10 (макет «Notifications (new)»). */
export const NOTIFICATIONS_FIRST_PAGE = 5;
export const NOTIFICATIONS_NEXT_PAGE = 10;
/** Скільки триматиметься «Скасувати» після «Вже зроблено». */
export const NOTIFICATION_UNDO_MS = 5000;

export function listNotifications(offset = 0, limit = NOTIFICATIONS_FIRST_PAGE) {
  return apiFetch<NotificationsPage>(
    `/api/notifications?offset=${offset}&limit=${limit}`,
    { silent: true },
  );
}

export function getUnreadNotificationsCount() {
  return apiFetch<{ unreadCount: number }>("/api/notifications/unread-count", {
    silent: true,
  });
}

export function markNotificationRead(id: string) {
  return apiFetch<{ ok: boolean; unreadCount: number }>(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    { method: "POST", silent: true },
  );
}

export function markAllNotificationsRead() {
  return apiFetch<{ ok: boolean; unreadCount: number }>(
    "/api/notifications/read-all",
    { method: "POST" },
  );
}

export type NotificationPrefs = {
  guestRsvp: boolean;
  upcomingPayments: boolean;
  taskDeadlines: boolean;
  partnerChanges: boolean;
  push: boolean;
  email: boolean;
  /** Імʼя партнера (є лише коли партнер приєднався). */
  partnerName?: string | null;
};

export function getNotificationPrefs() {
  return apiFetch<NotificationPrefs>("/api/notifications/prefs");
}

export function updateNotificationPrefs(patch: Partial<NotificationPrefs>) {
  return apiFetch<NotificationPrefs>("/api/notifications/prefs", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

// ───────────────────────── Чисті хелпери

const DAY_MS = 24 * 60 * 60 * 1000;

function plural(n: number, one: string, few: string, many: string) {
  const abs = Math.abs(n) % 100;
  const d = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (d === 1) return one;
  if (d >= 2 && d <= 4) return few;
  return many;
}

function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** «3 нових» у шапці. */
export function newNotificationsLabel(n: number) {
  return `${n} ${plural(n, "нове", "нові", "нових")}`;
}

/** Лічильник на дзвіночку: 1–9, далі «9+». */
export function bellBadgeText(n: number) {
  if (n <= 0) return "";
  return n > 9 ? "9+" : String(n);
}

/** «щойно», «15 хв тому», «2 год тому», «Учора», «3 дні тому», «2 тижні тому». */
export function formatNotificationTime(iso: string, now = Date.now()) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, now - then);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "щойно";
  if (mins < 60) return `${mins} хв тому`;
  const days = Math.round((startOfDay(now) - startOfDay(then)) / DAY_MS);
  if (days <= 0) return `${Math.floor(mins / 60)} год тому`;
  if (days === 1) return "Учора";
  if (days < 7) return `${days} ${plural(days, "день", "дні", "днів")} тому`;
  const weeks = Math.floor(days / 7);
  return `${weeks} ${plural(weeks, "тиждень", "тижні", "тижнів")} тому`;
}

export type NotificationGroup = {
  key: "today" | "earlier";
  title: string;
  items: NotificationFeedItem[];
};

/** Групи «Сьогодні / Раніше» за `updatedAt` (сортування — як прийшло з API). */
export function groupNotifications(
  items: NotificationFeedItem[],
  now = Date.now(),
): NotificationGroup[] {
  const today = startOfDay(now);
  const todayItems: NotificationFeedItem[] = [];
  const earlier: NotificationFeedItem[] = [];
  for (const item of items) {
    const at = new Date(item.updatedAt || item.createdAt).getTime();
    if (!Number.isNaN(at) && at >= today) todayItems.push(item);
    else earlier.push(item);
  }
  const groups: NotificationGroup[] = [];
  if (todayItems.length) groups.push({ key: "today", title: "Сьогодні", items: todayItems });
  if (earlier.length) groups.push({ key: "earlier", title: "Раніше", items: earlier });
  return groups;
}

/** Назва завдання з тексту сповіщення: перший жирний фрагмент у «лапках». */
export function notificationTaskTitle(item: NotificationFeedItem) {
  const quoted = item.segments.find((s) => s.bold && /^«.+»$/.test(s.text.trim()));
  return quoted ? quoted.text.trim() : "";
}

/** Підтвердження після «Вже зроблено» / «Позначити виконаним» (task_done_confirm). */
export function taskDoneSegments(item: NotificationFeedItem): NotificationSegment[] {
  const title = notificationTaskTitle(item);
  return title
    ? [{ text: "Готово! " }, { text: title, bold: true }, { text: " позначено виконаним" }]
    : [{ text: "Готово! Завдання позначено виконаним" }];
}

/** Підпис порожнього стану; `partnerGenitive` — імʼя партнера в родовому («Романа»). */
export function notificationsEmptyText(partnerGenitive?: string | null) {
  const who = partnerGenitive?.trim();
  return who
    ? `Тут з’являться нагадування про дедлайни, гостей і зміни від ${who}`
    : "Тут з’являться нагадування про дедлайни й гостей";
}

/** Додає сторінку до списку без дублів (між запитами могли зʼявитись нові). */
export function mergeNotificationPages(
  current: NotificationFeedItem[],
  next: NotificationFeedItem[],
) {
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...next.filter((item) => !seen.has(item.id))];
}
