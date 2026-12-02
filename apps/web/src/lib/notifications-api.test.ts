import { describe, expect, it } from "vitest";
import {
  bellBadgeText,
  formatNotificationTime,
  groupNotifications,
  mergeNotificationPages,
  newNotificationsLabel,
  notificationTaskTitle,
  notificationsEmptyText,
  taskDoneSegments,
  type NotificationFeedItem,
} from "./notifications-api";

const NOW = new Date(2026, 11, 2, 15, 0, 0).getTime();

function item(id: string, at: Date, extra: Partial<NotificationFeedItem> = {}): NotificationFeedItem {
  return {
    id,
    type: "deadline_early",
    segments: [{ text: "Дедлайн " }, { text: "«Замовити торт»", bold: true }, { text: " за 5 днів" }],
    icon: "deadline",
    href: "/checklist",
    actions: [],
    createdAt: at.toISOString(),
    updatedAt: at.toISOString(),
    isRead: false,
    ...extra,
  };
}

describe("notifications-api helpers", () => {
  it("bellBadgeText: 1–9, далі 9+", () => {
    expect(bellBadgeText(0)).toBe("");
    expect(bellBadgeText(3)).toBe("3");
    expect(bellBadgeText(9)).toBe("9");
    expect(bellBadgeText(12)).toBe("9+");
  });

  it("newNotificationsLabel відмінює", () => {
    expect(newNotificationsLabel(1)).toBe("1 нове");
    expect(newNotificationsLabel(3)).toBe("3 нові");
    expect(newNotificationsLabel(5)).toBe("5 нових");
    expect(newNotificationsLabel(11)).toBe("11 нових");
  });

  it("formatNotificationTime", () => {
    const ago = (ms: number) => new Date(NOW - ms).toISOString();
    expect(formatNotificationTime(ago(20_000), NOW)).toBe("щойно");
    expect(formatNotificationTime(ago(15 * 60_000), NOW)).toBe("15 хв тому");
    expect(formatNotificationTime(ago(2 * 3_600_000), NOW)).toBe("2 год тому");
    expect(formatNotificationTime(new Date(2026, 11, 1, 22, 0).toISOString(), NOW)).toBe("Учора");
    expect(formatNotificationTime(new Date(2026, 10, 29, 12, 0).toISOString(), NOW)).toBe("3 дні тому");
    expect(formatNotificationTime(new Date(2026, 10, 27, 12, 0).toISOString(), NOW)).toBe("5 днів тому");
    expect(formatNotificationTime(new Date(2026, 10, 15, 12, 0).toISOString(), NOW)).toBe("2 тижні тому");
    expect(formatNotificationTime("bad", NOW)).toBe("");
  });

  it("groupNotifications: Сьогодні / Раніше, порожні групи не показуємо", () => {
    const groups = groupNotifications(
      [item("a", new Date(2026, 11, 2, 10)), item("b", new Date(2026, 11, 1, 23))],
      NOW,
    );
    expect(groups.map((g) => [g.title, g.items.map((x) => x.id)])).toEqual([
      ["Сьогодні", ["a"]],
      ["Раніше", ["b"]],
    ]);
    expect(groupNotifications([item("b", new Date(2026, 10, 1))], NOW).map((g) => g.key)).toEqual([
      "earlier",
    ]);
  });

  it("назва завдання й підтвердження «Готово!»", () => {
    const n = item("a", new Date(NOW));
    expect(notificationTaskTitle(n)).toBe("«Замовити торт»");
    expect(taskDoneSegments(n)).toEqual([
      { text: "Готово! " },
      { text: "«Замовити торт»", bold: true },
      { text: " позначено виконаним" },
    ]);
    const plain = item("b", new Date(NOW), { segments: [{ text: "Сьогодні 3 дедлайни", bold: true }] });
    expect(taskDoneSegments(plain)).toEqual([{ text: "Готово! Завдання позначено виконаним" }]);
  });

  it("mergeNotificationPages без дублів", () => {
    const a = item("a", new Date(NOW));
    const b = item("b", new Date(NOW));
    expect(mergeNotificationPages([a], [a, b]).map((x) => x.id)).toEqual(["a", "b"]);
  });

  it("notificationsEmptyText", () => {
    expect(notificationsEmptyText("Романа")).toBe(
      "Тут з’являться нагадування про дедлайни, гостей і зміни від Романа",
    );
    expect(notificationsEmptyText(null)).toBe("Тут з’являться нагадування про дедлайни й гостей");
  });
});
