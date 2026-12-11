// Тактильний відгук за мапою DESIGN-SYSTEM.md, розділ 5. Звичайні тапи й навігація — без haptic.
import * as Haptics from "expo-haptics";

function safe(run: () => Promise<void>) {
  run().catch(() => undefined);
}

// Сповіщення (успіх / помилка / попередження) не дублюємо: помилку інколи ловлять і хук
// мутації, і екран — два поспіль «бз-бз» відчуваються як збій. Вибір і удари не чіпаємо.
const NOTIFY_GAP_MS = 300;
let lastNotifyAt = 0;

function notify(type: Haptics.NotificationFeedbackType) {
  const now = Date.now();
  if (now - lastNotifyAt < NOTIFY_GAP_MS) return;
  lastNotifyAt = now;
  safe(() => Haptics.notificationAsync(type));
}

export const haptics = {
  /** Перемикач, чекбокс, вибір у шторці */
  selection: () => safe(() => Haptics.selectionAsync()),
  /** Успішне збереження / створення */
  success: () => notify(Haptics.NotificationFeedbackType.Success),
  /** Помилка валідації / сервера */
  error: () => notify(Haptics.NotificationFeedbackType.Error),
  /** Видалення підтверджено */
  warning: () => notify(Haptics.NotificationFeedbackType.Warning),
  /** Свайп по рядку дійшов до порогу дії */
  threshold: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Початок перетягування, довгий тап */
  drag: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
};
