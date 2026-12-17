// Sentry: краші й помилки JS апки. Імпортувати першим у src/app/_layout.tsx.
// Без EXPO_PUBLIC_SENTRY_DSN (dev, тести) нічого не надсилає.
import * as Sentry from "@sentry/react-native";

import { scrubSentryEvent } from "@/lib/sentry-scrub";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn) && !__DEV__,
  // Без IP і даних користувача; трейси й відео сесій не пишемо
  sendDefaultPii: false,
  tracesSampleRate: 0,
  beforeSend: (event) => scrubSentryEvent(event),
  beforeBreadcrumb: (crumb) => {
    // Тексти з полів вводу (імена гостей, суми) у хлібні крихти не потрапляють
    if (crumb.category === "ui.input") return null;
    return crumb;
  },
});

export { Sentry };
