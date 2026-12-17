// Sentry — має імпортуватися першим у main.ts, до Nest і решти модулів.
// Без SENTRY_DSN (локально, у тестах) нічого не надсилає.
import * as Sentry from '@sentry/nestjs';

const dsn = process.env.SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  environment: process.env.NODE_ENV ?? 'development',
  // Без IP, cookie, заголовків (там токени), тіл запитів (паролі) і query
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
  },
  tracesSampleRate: 0,
  beforeSend(event) {
    if (event.request?.url) {
      event.request.url = event.request.url.replace(
        /\/(partner-invite|day-plan\/invite|day-plan\/shared|reset-password|invite)\/[^/?#\s]+/g,
        '/$1/:id',
      );
    }
    return event;
  },
});
