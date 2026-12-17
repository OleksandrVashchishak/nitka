# Вхід через Apple і Google на iOS — передача на Мак

**Стан (2026-12-17):** Apple Developer куплено, чекає підтвердження. Bundle id обирає Мак (власник погодив) — **один для iOS `bundleIdentifier` і Android `package`**, змінити після релізу не можна. Клієнти Google під нього теж створює Мак (п. 2).

Код готовий і лежить у `main`, але вимкнений: на iOS кнопки Apple немає, а Google показує «скоро». Вмикається змінними середовища, коли буде акаунт Apple Developer і справжній bundle id (крок 0.7 у `PLAN.md`). Рішення — `DECISIONS.md` №24 (Google) і №25 (Apple).

## Що вже зроблено (Windows)

- **API** `POST /api/auth/apple { identityToken, authorizationCode?, name? }`: перевіряє підпис токена ключами Apple (`https://appleid.apple.com/auth/keys`), `iss` і `aud` (= bundle id з `APPLE_CLIENT_IDS`). Шукає користувача за `apple_id`, далі за поштою, інакше створює акаунт без пароля (як Google). Код — `apps/api/src/auth/apple-auth.ts`, тести — `apple-auth.spec.ts`.
- Якщо задано ключ `.p8`, сервер міняє `authorizationCode` на refresh token Apple (`users.apple_refresh_token`), а при видаленні акаунта відкликає його (`/auth/revoke`). Цього вимагає App Store (5.1.1(v)).
- **Апка:** `src/lib/apple-sign-in.ts` (`expo-apple-authentication`), кнопка `components/auth/apple-sign-in-button.tsx` (системна `AppleAuthenticationButton`, «Продовжити з Apple», чорна, пігулка) під кнопкою Google на вході, на кроці 2.1 реєстрації і в запрошенні партнера. Дія `loginWithSocial("apple" | "google")` в auth-store — та сама логіка онбордингу, що й для Google.
- **Google на iOS:** код той самий, що на Android; бракує лише iOS-клієнта.

## 1. Apple Developer (власник, у браузері — можна з Windows)

Потрібен платний Apple Developer Program (99 $/рік).

1. **Identifiers → App ID** зі справжнім bundle id (той, що піде в `app.config.ts`), увімкнути **Sign In with Apple** (Enable as a primary App ID). EAS Build може зробити це сам, якщо збирати через EAS.
2. **Keys → +** → назва `fata Sign in with Apple`, галочка **Sign In with Apple** → Configure → primary App ID з п. 1 → Register → **Download** `.p8` (скачується один раз!). Записати **Key ID** (10 символів) і **Team ID** (Membership → Team ID).
3. **Services → Sign in with Apple for Email Communication** → додати домен `fatastudio.com` і адресу, з якої шлемо листи (`EMAIL_FROM` з `api.env`). Без цього листи на приховані адреси `@privaterelay.appleid.com` не доходять. Apple попросить SPF-запис для домену.

## 2. Google Cloud (проєкт `fata-studio`)

Доступ: власник додає акаунт Мака в IAM проєкту (роль Editor) або робить це разом з ним. Інструкція по проєкту — `docs/deploy/GOOGLE-AUTH.md`.

1. **Clients → Create client → iOS**: bundle id з п. 1.1 → Create. Записати iOS **Client ID**.
2. **Android під новий package.** Наявний клієнт «fata android debug» привʼязаний до тимчасового `com.anonymous.fatastudio` — після зміни `package` вхід через Google на Android без нового клієнта падає з `DEVELOPER_ERROR`. **Clients → Create client → Android** для кожного ключа підпису (package — новий, SHA-1 — свій):
   - debug (локальна збірка): `cd apps/mobile/android && ./gradlew signingReport` → `SHA1` варіанта debug (на Windows-машині зараз `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`, це `~/.android/debug.keystore` — на іншій машині інший);
   - EAS: `eas credentials -p android` → SHA-1 ключа збірки;
   - Google Play: Play Console → Test and release → App integrity → App signing key → SHA-1 (зʼявиться після першого завантаження).

   Android-клієнти в `GOOGLE_CLIENT_IDS` додавати **не треба**: апка на Android просить токен для веб-клієнта. Старий клієнт `com.anonymous.fatastudio` після переходу можна видалити.

## 3. Сервер (`/srv/fata/shared/api.env`, потім `systemctl restart fata-api`)

```bash
APPLE_CLIENT_IDS=<bundle id>
APPLE_TEAM_ID=<Team ID>
APPLE_KEY_ID=<Key ID>
APPLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"   # вміст .p8, переноси як \n
GOOGLE_CLIENT_IDS=<веб Client ID>,<iOS Client ID>   # веб-клієнт першим!
```

`GOOGLE_CLIENT_IDS` замінює `GOOGLE_CLIENT_ID` (лишити обидва не шкодить: береться `GOOGLE_CLIENT_IDS`). Колонки `apple_id`, `apple_refresh_token` створює `ensure-schema`. Без ключа `.p8` вхід працює, але токен при видаленні не відкликається — для релізу ключ потрібен.

## 4. Апка (`apps/mobile`)

- `app.config.ts`: справжній `ios.bundleIdentifier`.
- `.env` (локально) і `env` профілів у `eas.json`:
  ```
  EXPO_PUBLIC_APPLE_SIGN_IN=1
  EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=<iOS Client ID>
  ```
  Вони вмикають `ios.usesAppleSignIn` + плагін `expo-apple-authentication` і плагін Google з `iosUrlScheme` (Client ID навпаки — рахується сам).
- Нова dev-збірка: `npx expo prebuild --clean` → `npx expo run:ios` (або `eas build --profile development --platform ios`). Підпис — командою з акаунта Apple Developer (у безкоштовної «Personal Team» Sign in with Apple немає).

## 5. Перевірка (Мак)

Apple радить реальний айфон; симулятор — з увійденим Apple ID (Settings → Sign in), працює обмежено.

1. **Apple, новий акаунт з екрана входу:** «Продовжити з Apple» → Face ID → відкривається онбординг з першого кроку (без кроку «акаунт»), після «Розпочати» — кабінет. В адмінці / базі: `apple_id` заповнено, `apple_refresh_token` — якщо ключ налаштовано.
2. **Apple з прихованою поштою** («Hide My Email»): акаунт з `…@privaterelay.appleid.com`, лист «Вітаємо» доходить (якщо зроблено п. 1.3).
3. **Повторний вхід** тим самим Apple ID (Apple вже не дає імʼя й пошту) → той самий акаунт, кабінет.
4. **Реєстрація, крок 2.1 → Apple:** новий — йде на 2.2, весілля з відповідями онбордингу; Apple ID з поштою наявного акаунта — тост «Ви вже з нами», кабінет, весілля не перезаписане.
5. **Запрошення партнера** (`xcrun simctl openurl booted fatastudio://partner-invite/<token>`) → Apple → «Ти в спільному кабінеті пари».
6. **Скасування** (закрити вікно Apple / Google) — без помилки, лишаємось на екрані.
7. **Видалення акаунта** в Налаштуваннях (без пароля) → у Settings → Apple ID → Sign in with Apple апка зникає зі списку (відкликання спрацювало).
8. **Google на iOS:** ті ж сценарії 1, 4, 5, 6 з кнопкою Google.
9. Кнопка Apple на всіх трьох екранах: висота й радіус як у сусідньої Google, відступи однакові, на маленькому айфоні (SE) не переноситься.

Знайдене — у `QA-BUGS.md`; після проходження — запис у Журнал `PLAN.md` і `[x]` у кроці.
