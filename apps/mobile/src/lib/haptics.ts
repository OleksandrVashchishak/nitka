// Тактильний відгук за мапою DESIGN-SYSTEM.md, розділ 5. Звичайні тапи й навігація — без haptic.
import * as Haptics from "expo-haptics";

function safe(run: () => Promise<void>) {
  run().catch(() => undefined);
}

export const haptics = {
  /** Перемикач, чекбокс, вибір у шторці */
  selection: () => safe(() => Haptics.selectionAsync()),
  /** Успішне збереження / створення */
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Помилка валідації / сервера */
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  /** Видалення підтверджено */
  warning: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  /** Свайп по рядку дійшов до порогу дії */
  threshold: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Початок перетягування, довгий тап */
  drag: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
};
