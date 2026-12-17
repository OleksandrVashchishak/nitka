# Вхід через Google

Як працює: кнопка «Google» на `/login`, `/register` (крок акаунта) і в запрошенні партнера відкриває popup Google (Google Identity Services, code flow).
Веб отримує одноразовий `code` → `POST /api/auth/google { code }` → API міняє його на токени Google (з `GOOGLE_CLIENT_SECRET`), перевіряє ID-токен і видає наші JWT, як звичайний вхід.

- Користувача шукаємо за `google_id`, далі за поштою: наявний акаунт з тією ж поштою просто привʼязується до Google.
- Новий акаунт створюється без пароля (`password = ''`): вхід за поштою для нього неможливий, поки не задасть пароль у Налаштуваннях («Встановити пароль» — без поточного) або через «Забули пароль?». Видалення акаунта — без пароля.
- Відповідь має `created: true` для нового акаунта: з `/login` веде в онбординг, з `/register` — продовжує онбординг. Наявний акаунт з `/register` просто входить, його весілля не перезаписується.
- Мобілка (Android) шле `{ idToken }` з нативного Google Sign-In; токен видано для веб-клієнта, тож сервер нічого додаткового не потребує. Деталі — `docs/mobileApp/DECISIONS.md` №24.

## Мобілка

- `apps/mobile/.env` і `eas.json`: `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` = Client ID **веб**-клієнта.
- Android: OAuth-клієнт типу Android на кожен ключ підпису (package + SHA-1). Є: «fata android debug» (`com.anonymous.fatastudio`, debug.keystore). Перед EAS-збірками додати SHA-1 з `eas credentials`, перед Play — з Play Console (App signing). Помилка `DEVELOPER_ERROR` = немає клієнта з цим SHA-1.
- iOS: iOS-клієнт (`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`), його ID дописати в `GOOGLE_CLIENT_IDS` на сервері (першим лишається веб-клієнт). Разом із Sign in with Apple — покроково в `docs/mobileApp/IOS-SIGN-IN.md`.

## 1. Google Cloud Console (один раз)

1. https://console.cloud.google.com → створити проєкт `fata-studio`.
2. **APIs & Services → OAuth consent screen** (Google Auth Platform → Branding):
   - User type: **External**;
   - App name `fata.studio`, support email, логотип (необовʼязково — з логотипом Google вимагає перевірку бренду);
   - Authorized domains: `fatastudio.com`;
   - App home page `https://fatastudio.com`, Privacy policy `https://fatastudio.com/privacy`, Terms `https://fatastudio.com/terms`.
   - Scopes (Data access): лише `openid`, `email`, `profile` — вони не «чутливі», перевірка застосунку не потрібна.
   - Audience: натиснути **Publish app** (In production). Поки статус Testing, увійти можуть лише додані test users.
3. **Credentials → Create credentials → OAuth client ID → Web application**, назва `fata web`:
   - Authorized JavaScript origins: `https://fatastudio.com`, `http://localhost:3000`;
   - Authorized redirect URIs: не потрібні (popup, `postmessage`).
4. Скопіювати **Client ID** і **Client secret**.

## 2. Сервер (VPS)

```bash
ssh root@85.208.51.220
nano /srv/fata/shared/api.env     # додати:
# GOOGLE_CLIENT_ID=<client id>
# GOOGLE_CLIENT_SECRET=<client secret>
nano /srv/fata/shared/web.env     # додати:
# NEXT_PUBLIC_GOOGLE_CLIENT_ID=<той самий client id>
sudo -u fata /srv/fata/current/deploy/deploy.sh   # NEXT_PUBLIC_* вшивається в білд — потрібен передеплой
```

Колонку `users.google_id` створює `ensure-schema` при старті API.

## 3. Локально

`apps/api/.env`: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`; `apps/web/.env.local`: `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. Origin `http://localhost:3000` має бути в клієнті (п. 1.3). Після зміни `.env.local` — перезапустити `npm run web`.

## Перевірка

- `/login` → Google → вибір акаунта → кабінет (новий акаунт — онбординг).
- Помилка `redirect_uri_mismatch` / `origin_mismatch` — у клієнті немає цього origin.
- «Вхід через Google не налаштовано» — немає змінних в `api.env`; «ще не налаштовано» у браузері — немає `NEXT_PUBLIC_GOOGLE_CLIENT_ID` у білді.
