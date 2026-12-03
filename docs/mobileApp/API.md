# API для мобілки — контракт і правила сумісності

Апка працює з тим самим API, що й веб: `apps/api`, префікс `/api`, Swagger на `/docs`.

## 1. Головне правило: сумісність зі старими версіями апки

Сайт оновлюється в усіх одразу, а апку люди оновлюють тижнями. Тому кожна зміна API має працювати зі **всіма версіями апки, не старішими за `minSupported`**.

Можна:
- додавати нові ендпоінти;
- додавати нові **необов'язкові** поля у відповідь і в запит;
- додавати нові значення в enum, **якщо апка вміє ігнорувати невідомі** (див. нижче).

Не можна (без процедури з розділу 2):
- видаляти або перейменовувати ендпоінти й поля;
- змінювати тип чи формат поля (рядок → число, формат дати);
- робити необов'язкове поле запиту обов'язковим;
- змінювати семантику (те саме поле тепер означає інше).

Апка зі свого боку:
- ігнорує невідомі поля;
- невідоме значення enum показує безпечно (fallback: нейтральний статус / приховати), не падає;
- не покладається на порядок полів чи елементів, якщо API його не гарантує.

## 2. Процедура «ламаючої» зміни

1. Додати нову версію поля чи ендпоінта поруч зі старою.
2. Випустити апку, яка використовує нову.
3. Підняти `minSupported` до цієї версії (розділ 4), коли більшість оновилась.
4. Тільки після цього прибрати старе з API.

Кожну таку зміну записувати в `DECISIONS.md`.

## 3. Авторизація

- `POST /api/auth/login`, `POST /api/auth/register` → `{ user, accessToken, refreshToken, ... }`.
- `POST /api/auth/refresh` (refresh token) → нова пара токенів.
- `POST /api/auth/logout`, `GET/PATCH /api/auth/me`, `POST /api/auth/change-password`, `DELETE /api/auth/account`.
- `POST /api/auth/verify-email`, `resend-verification`, `forgot-password`, `reset-password`, `GET /api/auth/check-email`.
- Заголовок `Authorization: Bearer <accessToken>`. На 401 клієнт один раз пробує refresh, потім робить вихід (логіка як у `apps/web/src/lib/client-api.ts`).
- Токени зберігаються тільки в `expo-secure-store`.

## 4. Версія апки (крок 0.6, зроблено)

`GET /api/app/version` — публічний, без авторизації:

```json
{
  "ios":     { "minSupported": "1.0.0", "latest": "1.0.0", "storeUrl": "https://apps.apple.com/..." },
  "android": { "minSupported": "1.0.0", "latest": "1.0.0", "storeUrl": "https://play.google.com/..." }
}
```

- Значення беруться з env API, щоб міняти без деплою коду (на Render — Environment сервісу `nitka-api`, після зміни сервіс перезапускається сам):

  | Змінна | Що | Без значення |
  |---|---|---|
  | `APP_IOS_MIN`, `APP_ANDROID_MIN` | мінімальна підтримувана версія | `1.0.0` |
  | `APP_IOS_LATEST`, `APP_ANDROID_LATEST` | остання версія в сторі | `1.0.0` |
  | `APP_IOS_STORE_URL`, `APP_ANDROID_STORE_URL` | посилання на апку в сторі | `""` (кнопки «Оновити» немає) |

  Некоректна версія (не `X.Y.Z`) замінюється на `1.0.0`, ендпоінт не падає.
- Код: `apps/api/src/app-version/` (логіка в `app-version.logic.ts`, тест `app-version.spec.ts`). `apps/api/dist` закомічений, тож після змін — `npm run build:nest` в `apps/api` і коміт відповідних файлів `dist`.
- Апка (`apps/mobile/src/hooks/use-version-check.ts`) порівнює свою `version` з `app.config.ts`:
  - нижча за `minSupported` → блокувальний екран «Потрібне оновлення» (`src/screens/update/`);
  - нижча за `latest` → підказка «Доступна нова версія fata.studio» знизу, не частіше разу на 3 дні (час останнього показу — у `expo-secure-store`).
- Помилка запиту не блокує апку.

## 5. Пуш-сповіщення (бекенд уже готовий)

- `POST /api/notifications/push-token` — `{ token: string, platform?: "ios" | "android" }` (`RegisterPushDto`), зберігається в `PushDevice`.
- `DELETE /api/notifications/push-token` — при виході з акаунту.
- Відправка через Expo Push API у `NotificationsService.sendPush`. Канал push вмикається в налаштуваннях (`GET/PATCH /api/notifications/prefs`, поле `push`).
- Список і стан: `GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/:id/read`, `POST /api/notifications/read-all`.
- Веб і апка ходять на ці ендпоінти через спільний `apps/web/src/lib/notifications-api.ts` (з кроку 2.7). Налаштування сповіщень (форма prefs) у вебі ще стара.
- **Відкрити до кроку 2.8:** перевірити, чи payload пуша містить достатньо даних для переходу на потрібний екран (`type`, id сутності). Якщо ні, сумісно додати поле `data` (наприклад `{ "route": "/checklist", "id": "..." }`).

## 6. Файли

- `POST /api/uploads` (multipart, поле `file`) → `{ url, provider }`.
- В апці: `expo-image-picker` → стиснення `expo-image-manipulator` (параметри як у `apps/web/src/lib/compress-image.ts`) → FormData з `File` із `expo-file-system` (`expo/fetch` не приймає `{ uri, name, type }`), готовий хелпер — `src/lib/upload-image.ts`.
- Дошки натхнення: `GET` / `PUT /api/weddings/me/inspiration` → `{ boards }` (`null` — ще не зберігали); `PUT` замінює весь список. Веб-шар — `lib/inspiration-api.ts`.

## 7. Модулі API, які використовує апка

| Модуль API | Веб-шар (реюз) | Фаза |
|---|---|---|
| `auth` | `lib/auth-api.ts` | 1–2 |
| `weddings` | `lib/dashboard-api.ts` та ін. | 2 |
| `guests` | `lib/guests-api.ts` | 1 |
| `budget` | `lib/budget-api.ts` | 2 |
| `notifications` | `lib/notifications-api.ts` — застарілий, див. розділ 5 | 2 |
| `contact` | `lib/contact-api.ts` | 2 |
| `uploads` | `client-api.ts` → `uploadFile` | 2–4 |
| `vendors` | `lib/vendor-manager.ts` | 4 |
| `day-plan` | `lib/day-plan-share-api.ts` | 4 |
| `seating` | `lib/seating-api.ts` | 4 |
| `website` | `lib/website-api.ts` | 4 |
| `invitations` | `lib/invitations-api.ts` | 4 |
| `admin`, `content` | — | не в апці |

Точні шляхи ендпоінтів дивитися у веб-шарах і Swagger, тут не дублюються, щоб не застарівали.

## 8. Середовища

| Де | `EXPO_PUBLIC_API_URL` | Звідки береться |
|---|---|---|
| Android-емулятор, локально | `http://10.0.2.2:3001` | `apps/mobile/.env` (шаблон `.env.example`) |
| Телефон у тій самій Wi-Fi | `http://<LAN-IP комп'ютера>:3001` (зараз `192.168.0.101`, міняється між мережами — `ipconfig`) | `apps/mobile/.env` |
| preview / production | `https://nitka-api.onrender.com` (з `render.yaml`) | профіль у `eas.json` (крок 0.7) |

- Значення вшивається в бандл під час збірки. Змінив `.env` — перезапусти Metro з `--clear`.
- `app.config.ts` не дасть зібрати профіль `preview`/`production`, якщо адреса не `https://…`.
- Без змінної `client-api` мобілки бере `http://10.0.2.2:3001`, веб-шари — `http://localhost:3001` (у прод-збірці цього не буде через перевірку вище).
- API слухає `0.0.0.0` (`apps/api/src/main.ts`), у брандмауері Windows є правило «NITKA API 3001» для всіх профілів мережі. CORS на нативні запити не впливає.
- Прод-API на безкоштовному плані Render: після простою перший запит може йти до хвилини.
- HTTP без TLS дозволений тільки в debug-збірках Android (dev build), у релізі — тільки https.
