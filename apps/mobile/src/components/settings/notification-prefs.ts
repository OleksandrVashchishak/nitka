// Налаштування › Сповіщення: форма GET / PATCH /api/notifications/prefs
// (notification-catalog.ts API: DEFAULT_SETTINGS, NotificationPrefsView) і тексти екрана
// (Figma «Settings / Сповіщення», 1871:11070).
import { uaNameGenitive } from "@/lib/ua-name-case";

export type NotificationTopic = "tasks" | "guests" | "partnerActivity" | "invitationAndDayPlan" | "milestones" | "tips";
export type TaskFrequency = "normal" | "less";
export type NotificationChannel = "push" | "email";

export type NotificationPrefs = Record<NotificationTopic, boolean> & {
  taskFrequency: TaskFrequency;
  channels: Record<NotificationChannel, boolean>;
  partnerName: string | null;
  hasPartner: boolean;
};

export type NotificationPrefsPatch = Partial<Record<NotificationTopic | NotificationChannel, boolean>> & {
  taskFrequency?: TaskFrequency;
};

/** Поки сервер не відповів — те саме, що DEFAULT_SETTINGS API. */
export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  tasks: true,
  taskFrequency: "normal",
  guests: true,
  partnerActivity: true,
  invitationAndDayPlan: true,
  milestones: true,
  tips: true,
  channels: { push: true, email: true },
  partnerName: null,
  hasPartner: false,
};

/** Оптимістичне оновлення: перемикач міняється одразу, до відповіді сервера. */
export function applyPrefsPatch(prefs: NotificationPrefs, patch: NotificationPrefsPatch): NotificationPrefs {
  const { push, email, ...rest } = patch;
  return {
    ...prefs,
    ...rest,
    channels: { push: push ?? prefs.channels.push, email: email ?? prefs.channels.email },
  };
}

type TopicItem = { key: NotificationTopic; label: string; description: string };

export function notificationTopics({ hasPartner, partnerName }: Pick<NotificationPrefs, "hasPartner" | "partnerName">): TopicItem[] {
  const partner = partnerName?.trim() || "партнер";
  const topics: (TopicItem | null)[] = [
    { key: "tasks", label: "Завдання та дедлайни", description: "Нагадування про дедлайни і завдання, які вам призначили" },
    { key: "guests", label: "Гості", description: "Хто ще не відповів і кому бракує місця в розсадці" },
    // Без партнера цих сповіщень не буває — перемикач нічого б не міняв.
    hasPartner ? { key: "partnerActivity", label: "Дії партнера", description: `Що ${partner} додає або змінює` } : null,
    {
      key: "invitationAndDayPlan",
      label: "Сайт-запрошення та план дня",
      description: "Нагадування опублікувати сайт і поділитися планом дня",
    },
    { key: "milestones", label: "Відлік і прогрес", description: "100 днів до весілля, половина плану готова тощо" },
    { key: "tips", label: "Підказки", description: "Поради, як налаштувати fata.studio під себе" },
  ];
  return topics.filter((topic): topic is TopicItem => topic !== null);
}

export const TASK_FREQUENCIES: { key: TaskFrequency; label: string; description: string }[] = [
  { key: "normal", label: "Звичайна (рекомендуємо)", description: "Два нагадування до дедлайну і повтори, якщо прострочено" },
  { key: "less", label: "Рідше", description: "Одне нагадування перед дедлайном, без повторів" },
];

export function notificationsIntro({ hasPartner, partnerName }: Pick<NotificationPrefs, "hasPartner" | "partnerName">): string {
  const intro = "Оберіть, про що вам нагадувати.";
  if (!hasPartner) return intro;
  const name = partnerName?.trim();
  return `${intro} Налаштування діють лише для вас — у ${name ? uaNameGenitive(name) : "партнера"} свої.`;
}
