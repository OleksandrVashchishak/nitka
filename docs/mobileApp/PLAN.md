# Мобільна апка fata.studio — покроковий план

> Документ для агентів і для мене. Робимо **строго по кроках, по одному за раз**.
> Після кожного кроку: перевірка → відмітка `[x]` тут → запис у «Журнал» внизу → коміт.
> Не перескакувати й не робити «заодно» те, що належить іншому кроку.
>
> Інші документи цієї папки: [README](README.md) (з чого почати), [DEV-RULES](DEV-RULES.md), [TESTING](TESTING.md), [DESIGN-SYSTEM](DESIGN-SYSTEM.md), [API](API.md), [RELEASE](RELEASE.md), [DECISIONS](DECISIONS.md), [SCREENS](SCREENS.md).

## 0. Що ми робимо

Нативна апка для iPhone і Android на **React Native + Expo**. Вона повторює екрани й дизайн **мобільного адаптиву** кабінету fata.studio, але відчувається як справжня мобільна апка: нативні переходи, свайп назад, шторки з жестами, pull-to-refresh, тактильний відгук, плавні анімації. Працює на тому ж API (`apps/api`), компоненти свої, без готового UI-кіту.

**Стратегія:** спершу один наскрізний зріз (вхід → таби → Гості), на ньому з'являються перші компоненти. Далі решта першої версії, **ранній реліз**, а інші розділи йдуть оновленнями.

## 1. Ключові рішення (не переглядати без запиту)

| Тема | Рішення |
|---|---|
| Фреймворк | Expo (остання стабільна SDK) + React Native, TypeScript strict, `apps/mobile` з власним `package.json` |
| Навігація | Expo Router: native stack для свайпу назад, tabs для нижнього меню |
| Дані | TanStack Query + Zustand, як у вебі. Дані оновлюються при поверненні апки з фону (партнер міг змінити) |
| Стилі | `StyleSheet` + токени бренду в `src/theme/` (з SCSS вебу). Без Tailwind і UI-кітів |
| Анімації | Reanimated + Gesture Handler |
| Базові бібліотеки | `react-native-reanimated`, `react-native-gesture-handler`, `@gorhom/bottom-sheet`, `react-native-keyboard-controller`, `@shopify/flash-list`, `react-native-safe-area-context`, `react-native-svg`, `expo-haptics`, `expo-image`, `expo-secure-store`, `expo-notifications`, `expo-image-picker`, `expo-image-manipulator` |
| Пізніше | `@shopify/react-native-skia` (розсадка), `react-native-webview` (сайт) |
| Збірка | EAS Build (iOS у хмарі, Mac не потрібен), EAS Submit, EAS Update (OTA) |
| Пуші | Expo Push. **Бекенд уже готовий:** `PushDevice`, `RegisterPushDto`, `sendPush` в `apps/api/src/notifications/notifications.service.ts` |
| Авторизація | Bearer access + refresh, як у `apps/web/src/lib/client-api.ts` / `auth-store.ts`. Токени в SecureStore |
| Сумісність з API | Старі версії апки живуть у людей тижнями. **API змінюємо тільки сумісно**: додавати поля й ендпоінти можна, а перейменовувати, видаляти чи міняти формат — ні. Апка має механізм примусового оновлення (крок 0.6) |
| Мова | українська, бренд **fata.studio** (`.cursor/rules/brand.mdc`) |

Нові бібліотеки поза списком додаємо тільки з поясненням у Журналі.

## 2. Як використовувати те, що вже є у вебі

### 2.1 Беремо напряму

- **API** без змін. Swagger доступний на `/docs`.
- **Чиста логіка** `apps/web/src/lib/*.ts` без DOM/Next (smart-planning, seating-*, seat-layout, guest-party, day-plan, list-search, phone-mask, ua-name-case, ua-cities, cabinet-categories тощо) разом із тестами.
- **API-шари** `apps/web/src/lib/*-api.ts`: типи + запити. `@/lib/client-api`, який вони імпортують, підміняється мобільним; `@/lib/toast` (чистий zustand) береться з вебу як є (крок 0.4, `DECISIONS.md` №7).
- **Тексти UI** беремо дослівно.

### 2.2 Беремо як еталон (переписуємо 1:1)

- Кожен екран вебу — це ТЗ: структура, стани (завантаження, порожньо, помилка), валідація, тексти.
- SCSS — джерело чисел. Брати значення з `@media (max-width: 768px)`.
- Motion-токени з `apps/web/src/styles/ui/_motion.scss`.
- Тести компонентів `*.test.tsx` описують поведінку.

### 2.3 Пишемо по-мобільному

- Розмітку з `div` і SCSS переписуємо на `View`/`Text`/`Pressable` + `StyleSheet`. CSS-анімації й GSAP переписуємо на Reanimated.
- DOM-речі (`window`, `iframe`, `localStorage`, `input type=file`, hover) замінюємо мобільними аналогами.
- Там, де веб імітує мобільне (оверлей «Ще», дровери), робимо справжнє: bottom sheet із жестами, native stack.

## 3. Правила роботи агента

Повні правила — [DEV-RULES.md](DEV-RULES.md), перевірка — [TESTING.md](TESTING.md). Головне:

1. Бери **перший невиконаний крок**, прочитай його і веб-файли з «Еталону». Нічого поза кроком: знайдене записуй у «Відкриті питання».
2. **Компоненти з'являються, коли вони потрібні екрану.** Наперед «на майбутнє» не робимо.
3. Крок закритий тільки після перевірки за `TESTING.md` (скриншот емулятора vs адаптив, Maestro, `mobile:check`, для iOS — запис «потрібна перевірка на айфоні»).

## 4. Структура `apps/mobile`

Див. [DEV-RULES.md](DEV-RULES.md), розділ 2.

---

## 5. План

Позначки: `[ ]` не почато, `[~]` в роботі, `[x]` готово.

### Фаза 0 — Фундамент

- [x] **0.1 Інвентаризація адаптиву.**
  Пройти всі сторінки кабінету на ширині 375 і заповнити шаблон [SCREENS.md](SCREENS.md): маршрут → веб-компонент → стани → модалки/шторки → складність (S/M/L) → у першу версію чи пізніше (пропозиція, затверджую я).
  *Еталон:* `apps/web/src/app/*`, `lib/routes.ts` (`CABINET_PREFIXES`), `components/cabinet-bottom-nav.tsx`, `components/cabinet-more-menu.tsx`.
  *Готово, коли:* покриті всі маршрути кабінету, auth-флоу й онбординг. Список першої версії затверджено мною.

- [x] **0.2 Середовище перевірки на Windows.**
  Android Studio + емулятор (Pixel, середній екран), JDK, `adb` у PATH, Maestro CLI (якщо на Windows не запускається нативно — через WSL). Описати в `scripts/LOCAL.md`, як запустити емулятор, зробити скриншот і прогнати флоу.
  Важливо: частина базових бібліотек (keyboard-controller, bottom-sheet та ін.) не працює в Expo Go, тому для Android одразу використовуємо **dev build, зібраний локально** (`npx expo run:android`). EAS потрібен тільки для iOS (крок 0.7).
  *Готово, коли:* агент сам знімає скриншот емулятора і прочитує його.

- [x] **0.3 Створити `apps/mobile`.**
  `create-expo-app` (Expo Router, TS), ESLint, strict TS, аліас `@/` → `apps/mobile/src`. Кореневі скрипти: `mobile`, `mobile:android`, `mobile:check`. Оновити `CLAUDE.md`, `AGENTS.md` (таблиця застосунків) і `scripts/LOCAL.md`.
  Правила `.claude/rules/mobile.md` і `.cursor/rules/mobile.mdc` уже створені. Якщо скрипти чи структура вийшли інакше, ніж описано в доках, оновити `DEV-RULES.md`, `TESTING.md` і правила.
  Додати `apps/mobile/.screenshots/` у `.gitignore`.
  *Готово, коли:* екран «fata.studio» відкривається в емуляторі, доки відповідають реальності.

- [x] **0.4 Спільний код з вебом.**
  Metro (`watchFolders` на `apps/web/src/lib`) + резолвер, **без змін у вебі**:
  - у веб-файлах `@/lib/client-api` і `@/lib/toast` резолвляться в мобільні реалізації;
  - решта `@/lib/*` іде у `apps/web/src/lib/*`;
  - імпорт `react-dom`, `next/*` або веб-компонентів зупиняє збірку з помилкою.

  **Змінні середовища у веб-файлах:** `auth-api.ts`, `client-api.ts`, `dashboard-api.ts`, `contact-api.ts`, `website-api.ts` читають `process.env.NEXT_PUBLIC_API_URL`. Expo підставляє тільки `EXPO_PUBLIC_*`, тож без налаштування там буде `localhost:3001`. Налаштувати в babel/metro мобілки підстановку `process.env.NEXT_PUBLIC_API_URL` = `EXPO_PUBLIC_API_URL`, вебу не чіпати.
  **Тести:** тести вебу написані на vitest (`import ... from "vitest"`), jest-expo їх не запустить. Тому логіку вебу тестує сам веб (`npm test --prefix apps/web`), а мобілка тестує тільки свій код (`jest-expo`). Скрипт `mobile:check` = tsc мобілки + jest мобілки + vitest вебу.
  **Захист від тихих поломок:** додати в `.claude/rules/frontend.md` і `.cursor/rules/frontend.mdc` правило «змінив `apps/web/src/lib` — прожени `npm run mobile:check`». Плюс версіонований pre-commit хук без нових залежностей: `.githooks/pre-commit` + `git config core.hooksPath .githooks` (команду описати в `scripts/LOCAL.md`); хук запускає `mobile:check`, коли змінено `apps/web/src/lib/**`.
  План Б, якщо резолвер крихкий: скрипт `scripts/sync-shared.cjs` копіює файли в `apps/mobile/src/shared/` (+ режим `--check`). Рішення записати в Журнал.
  *Готово, коли:* у мобілці працюють імпорти `smart-planning.ts` і `guests-api.ts` з типами, `mobile:check` зелений.

- [x] **0.5 Конфіг середовищ.**
  `app.config.ts` з `EXPO_PUBLIC_API_URL`: локально це LAN-IP комп'ютера (емулятор Android: `10.0.2.2`), прод — прод-API з `render.yaml`. Перевірити, що API в dev доступний з телефона.
  *Готово, коли:* з емулятора й телефона проходить запит до API.

- [x] **0.6 Примусове оновлення (зміна в API, сумісна).**
  Публічний ендпоінт `GET /api/app/version`, формат і env — у [API.md](API.md), розділ 4. Апка на старті перевіряє версію: нижча за `minSupported` — блокувальний екран «Оновіть апку» з кнопкою в стор; нижча за `latest` — ненав'язлива підказка.
  *Готово, коли:* підміною значень в env перевірено обидва сценарії.

- [~] **0.7 EAS і акаунти.** *(eas.json готовий; чекає акаунтів і bundle id — `RELEASE.md`, «Що лишилось для кроку 0.7»)*
  `eas.json` (development / preview / production), bundle id / package (узгодити зі мною), перший dev build для Android і iOS.
  *Потрібно від мене:* Expo-акаунт; **Apple Developer** — вирішити, фізособа (в сторі буде ім'я) чи організація (потрібні юрособа й D-U-N-S, займає тижні, тож починати одразу); Google Play Console.
  *Готово, коли:* dev build встановлено на мій айфон і в емулятор, з айфона проходить запит до локального API через LAN-IP (хвіст кроку 0.5).

---

### Фаза 1 — Наскрізний зріз: вхід → таби → Гості

Мета: один повністю робочий розділ, на якому з'являються токени, перші примітиви й патерни. Усе, що з'явиться тут, стане зразком для решти.

- [x] **1.1 Токени, шрифти, іконки (мінімум).**
  `src/theme/`: кольори (`apps/web/src/styles/globals.scss`, змінні кабінету), типографіка, відступи, радіуси, motion (`_motion.scss` → `Easing.bezier` і тривалості, плюс пружини для жестів). Шрифти з `apps/web/src/fonts` і `lib/fonts.ts`: для RN потрібні ttf/otf. **Перевірити ліцензію Akzidenz на вбудовування в апку** і винести питання до мене. Іконки (`react-native-svg`) переносимо тільки ті, що потрібні зрізу.
  *Готово, коли:* у компонентах немає хардкоду кольорів і розмірів, шрифти відображаються.

- [x] **1.2 Клієнт API і сесія.**
  `src/lib/client-api.ts` з контрактом вебу (`apiFetch`, `silent`, `successToast`, рефреш при 401, тексти помилок); `toast.ts` уже спільний з вебом (0.4); `auth-store` (Zustand, SecureStore); відновлення сесії під splash; вихід з акаунту. Оновлення запитів при поверненні з фону (`focusManager` + `AppState`).
  *Готово, коли:* веб-модуль `guests-api.ts` працює з мобільним клієнтом, після перезапуску сесія жива.

- [~] **1.3 Вхід.** *(потрібна перевірка на айфоні — після 0.7)*
  Екран логіну (`login-form.tsx`, `auth-split-shell.tsx` у мобільному вигляді). Примітиви, які знадобляться: `Button`, `TextInput`, `Field` (порт з `apps/web/src/components/ui/` з тими самими props), `Toast`. Клавіатура не перекриває поля, правильні `textContentType`/`autoComplete` (автозаповнення паролів iOS).
  *Готово, коли:* вхід тестовим акаунтом на емуляторі, Maestro-флоу `login.yaml`.

- [~] **1.4 Каркас кабінету.** *(потрібна перевірка на айфоні — після 0.7)*
  Таби як `cabinet-bottom-nav.tsx` (Огляд, Завдання, Гості, Бюджет + «Ще»), «Ще» відкривається шторкою (`Sheet` на `@gorhom/bottom-sheet`) зі списком `cabinet-more-menu.tsx`, пункти пушать native-stack екрани зі свайпом назад. Шапка (`cabinet-page-header.tsx`, `cabinet-back-title.tsx`), дзвіночок і меню профілю поки заглушки. Безпечні зони, статус-бар.
  *Готово, коли:* можна пройти по всіх розділах (заглушки), свайп назад працює.

- [ ] **1.5 Гості — список.**
  *Еталон:* `guests-page.tsx` (не `spysok-gostey-page.tsx`, це маркетингова сторінка), `lib/guests-api.ts`, `lib/guest-party.ts`, `lib/list-search.ts`, `styles/cabinet/guests.scss`. FlashList, групи і пари, RSVP-статуси, пошук (`cabinet-search.tsx`), фільтри (`cabinet-filters-sheet.tsx`, `cabinet-mobile-filters-bar.tsx`, `cabinet-filter-group.tsx`), порожній стан, лоадер, помилка, pull-to-refresh, stagger першої появи (до 8 елементів).
  *Готово, коли:* скриншот збігається з адаптивом, флоу `guests-list.yaml`.

- [ ] **1.6 Гості — створення, редагування, видалення.**
  Форма гостя в шторці, примітиви `Select` (через шторку), `Checkbox`, `Radio`, `PhoneInput` (`phone-mask.ts`), `ConfirmSheet` (як `delete-confirm-modal.tsx`), `ContextMenu` (як `cabinet-context-menu.tsx`), свайп по рядку, haptic на ключових діях, оптимістичні оновлення як у вебі. Імпорт CSV (`guests-import-csv-modal.tsx`) — питання до мене.
  *Готово, коли:* повний CRUD на тестовому акаунті, флоу `guests-crud.yaml`, перевірка на айфоні від мене.

- [ ] **1.7 Ретро зрізу.**
  Записати в Журнал, які патерни склалися (як влаштований екран-список, форма в шторці, обробка помилок) і що варто поправити до того, як тиражувати. Коротко оновити правило `mobile.md`.

---

### Фаза 2 — Решта першої версії

Склад остаточно визначає 0.1. Орієнтовно:

- [ ] **2.1 Реєстрація, забув пароль, підтвердження email.** *Еталон:* `register-form.tsx`, `lib/onboarding-draft.ts`, `forgot-password-form.tsx`, `confirm-email-form.tsx`. Посилання з листів (скидання пароля тощо) у першій версії відкривають сайт, як зараз.
- [ ] **2.2 Огляд.** *Еталон:* `couple-dashboard.tsx`, `couple-overview.tsx`, `couple-post-wedding-overview.tsx`, `lib/dashboard-api.ts`, `partner-invite-banner.tsx`, `use-animated-progress.ts`. Анімовані прогреси на Reanimated.
- [ ] **2.3 Розумне планування.** *Еталон:* `smart-planning-wizard.tsx`, `lib/smart-planning*.ts` (імпорт). Кроки з анімацією та haptic.
- [ ] **2.4 Завдання.** *Еталон:* `couple-checklist-page.tsx`, `task-assignee-menu.tsx`, `cabinet-task-icons.tsx`. Свайп по рядку, фільтри, пошук.
- [ ] **2.5 Бюджет.** *Еталон:* `budget-page.tsx`, `lib/budget-api.ts`.
- [ ] **2.6 Налаштування.** *Еталон:* `couple-settings-page.tsx`, `components/settings/*`. Профіль (поле роду «наречена / наречений» — тільки якщо на той момент воно вже є у вебі), пароль, партнер, сповіщення, **видалення акаунту** (вимога App Store), експорт (`settings-export.ts` → share sheet).
- [ ] **2.7 Сповіщення в апці.** *Еталон:* `cabinet-notifications.tsx`. Екран, бейдж на дзвіночку. Увага: веб-шар `lib/notifications-api.ts` ще ходить на старий `/api/notifications/summary`, а бекенд уже перейшов на нові ендпоінти (`API.md`, розділ 5). Якщо веб на той момент не оновлено, мобілка використовує нові ендпоінти через свій шар, а оновлення вебу — окреме питання до мене.
- [ ] **2.8 Пуші.** Запит дозволу в доречний момент (не на старті), Expo push token → ендпоінт реєстрації пристрою (`token`, `platform`), видалення при виході, тап по пушу відкриває потрібний екран (якщо треба, сумісно доповнити payload в API), бейдж на іконці. FCM + APNs через EAS.
- [ ] **2.9 Підтримка й Відгуки.** *Еталон:* `support-page.tsx`, `feedback-page.tsx`, `lib/contact-api.ts`.
- [ ] **2.10 Розділи, що не ввійшли в першу версію.** Пункт у «Ще» відкриває відповідну сторінку сайту у вбудованому браузері (`expo-web-browser`) або показує «скоро в апці» (рішення моє).
- [ ] **2.11 Полірування.** Аудит усіх екранів: haptic, press-стани, skeleton, жести закриття, Reduce Motion, великий шрифт системи не ламає верстку, дати й числа українською відображаються правильно на обох платформах (Hermes `Intl`).

---

### Фаза 3 — Реліз першої версії

- [ ] **3.1 Splash, іконка, назва.** *Потрібно від мене:* іконка і splash.
- [ ] **3.2 Реальні пристрої:** маленький iPhone (SE), великий iPhone, бюджетний Android. Продуктивність на 500+ гостях, холодний старт.
- [ ] **3.3 Юридичне:** доповнити `/privacy` (апка, пуші, дані пристрою), App Privacy (Apple) і Data safety (Google).
- [ ] **3.4 Матеріали сторів:** назва, опис українською, скриншоти, тестовий акаунт для рев'ю.
- [ ] **3.5 TestFlight + Google Play Internal testing**, роздати тестерам, виправити знайдене.
- [ ] **3.6 Реліз** в обидва стори. Виставити `minSupported` / `latest` (крок 0.6). Описати в `scripts/LOCAL.md` процес оновлень: коли вистачає OTA (EAS Update, тільки JS), а коли потрібна нова збірка (нативні модулі, версія Expo SDK).

---

### Фаза 4 — Після релізу (оновленнями)

Кожен пункт — окремий реліз або OTA. Порядок уточнюється за відгуками.

- [ ] **4.1 Мої підрядники.** *Еталон:* `couple-my-vendors-page.tsx`, `lib/vendor-manager.ts`. Дзвінок і SMS через `Linking`.
- [ ] **4.2 План дня.** *Еталон:* `couple-day-plan-page.tsx`, `components/day-plan/*`, `lib/day-plan*.ts`. Перетягування подій, нативний share.
- [ ] **4.3 Дошка натхнення.** *Еталон:* `couple-inspiration-page.tsx`, `lib/inspiration-boards.ts`. Фото з камери й галереї.
- [ ] **4.4 Сайт-запрошення.** Рекомендовано: дашборд + превʼю у WebView + «Поділитися», а редагування відкривається у вебі. Повний нативний редактор — тільки за окремим рішенням.
- [ ] **4.5 Deep / Universal links.** Посилання з листів і шерінгу відкривають апку (підтвердження email, скидання пароля, `/partner-invite`, `/day-plan/invite`, `/day-plan/shared`). Потрібні `apple-app-site-association` і `assetlinks.json` на fata.studio (окремий маленький крок у вебі).
- [ ] **4.6 Розсадка.** *Еталон:* `couple-seating-page.tsx`, `seating-*.tsx`, `lib/seating-*.ts`, `lib/seat-layout.ts`, `docs/seating.md`, `.claude/rules/seating-wizard.md`. Skia, pinch-zoom і pan, перетягування гостей. Перед стартом розбити на підкроки: візард → перегляд → редагування → модалки.
- [ ] **4.7 Запрошення і картки імен** (якщо є в адаптиві).
- [ ] **4.8 Офлайн-мінімум:** кеш Query на диску, банер «Немає з'єднання».
- [ ] **4.9 Краш-репорти** (Sentry чи аналог — рішення моє).

---

## 6. Ризики

- **Ліцензія шрифтів** (1.1).
- **Акаунт Apple як організація** займає тижні, тож вирішити на старті (0.7).
- **Сумісність API зі старими версіями апки** — правило в розділі 1 + механізм 0.6.
- **Розсадка** — найризикованіший шматок, вона після релізу.
- **Редактор сайту** нативно — дуже дорого, тому WebView/веб.
- **Тихі поломки спільного коду** при змінах у `apps/web/src/lib` — хук і правило з 0.4.
- **iOS агент не бачить** — перевірка айфона завжди за мною.

## 7. Відкриті питання (до мене)

- Вхід через Google в апці (і тоді Sign in with Apple)? Див. `SCREENS.md`, питання 2.
- `/invitations` лишається тільки у вебі? Тестовий акаунт з майбутньою датою весілля для Огляду?
- **Akzidenz Grotesk Pro: чи є ліцензія на вбудовування в мобільну апку?** Якщо так — потрібні otf/ttf (або дозвіл конвертувати наявні woff2). Поки замість нього Montserrat.
- Тексти екрана «Потрібне оновлення» і підказки про нову версію (крок 0.6) — мої, в адаптиві їх немає.
- Apple Developer: фізособа чи організація?
- Bundle id / назва пакета.
- Іконка й splash.
- Імпорт гостей з CSV у мобілці? Пропозиція: ні, в адаптиві його немає.
- Розділи поза першою версією: вбудований браузер чи «скоро»?
- Сервіс краш-репортів.
- UI нової системи сповіщень у вебі (дзвіночок, налаштування) ще не зроблено: робимо до кроку 2.7 чи мобілка йде першою?

## 8. Журнал

| Дата | Крок | Що зроблено / рішення | Коміт |
|---|---|---|---|
| 2026-11-26 | — | Обрано стек (RN + Expo, без UI-кіту), складено план | — |
| 2026-11-26 | — | План переглянуто: наскрізний зріз замість «спершу вся дизайн-система», ранній реліз, перевірка через adb/Maestro, сумісність API + примусове оновлення, захист спільного коду | — |
| 2026-11-26 | — | Створено `docs/mobileApp/`: README, DEV-RULES, TESTING, DESIGN-SYSTEM, API, RELEASE, DECISIONS, шаблон SCREENS; правила `mobile.md` / `mobile.mdc` | — |
| 2026-11-26 | — | Доки звірено з кодом: env `NEXT_PUBLIC_API_URL` у веб-шарах, тести вебу на vitest, dev build Android локально, хук через `.githooks`, застарілий `notifications-api.ts`, поле роду ще не у вебі, прибрано дублювання правил у плані | — |
| 2026-11-26 | 0.1 | Пройдено всі екрани кабінету на 375 і код, заповнено `SCREENS.md`: стани, модалки, складність, пропозиція v1/later/web. Знахідки: меню профілю на мобілці приховане (вихід тільки в Налаштуваннях), дзвіночок тільки на Огляді, імпорт CSV прихований, на логіні є Google, `/invitations` без входу з меню, у тестового акаунта весілля вже минуло. Крок `[~]` до затвердження | — |
| 2026-11-26 | 0.1 | Склад v1 затверджено власником (як у `SCREENS.md`). Крок закрито | див. коміт `mobile: 0.1` |
| 2026-11-28 | 0.2 | Без Android Studio: JDK 17 (Microsoft), Android SDK через cmdline-tools (platform-tools, emulator, android-36, build-tools 36, образ google_apis x86_64), AVD `fata_pixel` (Pixel 7), Maestro 2.13.0 **нативно у Windows, WSL не потрібен**, аналітику Maestro вимкнено. Прискорення WHPX працює без змін. Агент знімає скриншот емулятора й читає його, smoke-флоу Maestro на системних Налаштуваннях пройшов. У PowerShell 5.1 `adb exec-out ... >` псує PNG — використовувати `adb pull` або cmd. Опис у `scripts/LOCAL.md`, «Мобілка» | див. коміт `mobile: 0.2` |
| 2026-11-28 | 0.3 | `apps/mobile` з шаблону Expo SDK 58 (RN 0.88, React 19.3, TS 6). **Маршрути живуть у `src/app/`** (так у шаблоні), DEV-RULES оновлено. Демо-код шаблону прибрано; залежності урізано до погодженого списку (`react-dom` лишився тільки як peer для `expo-router`); веб-платформу вимкнено (`platforms: ios, android`). ESLint (`eslint-config-expo` + заборона `react-dom`/`next/*`/веб-компонентів), strict TS, jest-expo + RNTL v14 (`await render`). Скрипти: `mobile`, `mobile:android`, `mobile:check`. Метро в `.claude/launch.json` («mobile»). На Windows Gradle падав через довгі шляхи (ninja 1.10 з CMake 3.22.1) — рішення: CMake 3.31.6 + `cmake.dir` в `android/local.properties`, описано в `LOCAL.md`. Екран «fata.studio» в емуляторі, Maestro `e2e/smoke.yaml` пройшов. **`mobile:check` поки червоний** через тести вебу: `components/ui/button.tsx` кличе `window.matchMedia`, якого немає в jsdom (2 unhandled errors, 109 тестів зелені) — було й до кроку, питання до мене | див. коміт `mobile: 0.3` |
| 2026-11-29 | 0.4 | Спільний код через резолвер Metro (план Б не знадобився), рішення — `DECISIONS.md` №7. `@/lib/*`: спершу `apps/mobile/src/lib`, потім `apps/web/src/lib` (Metro, TS paths, Jest). Мобільний `client-api.ts` з контрактом вебу (без токенів — крок 1.2); **`toast.ts` вебу береться як є** (чистий zustand), а не підміняється. Пакети тільки з `apps/mobile/node_modules`. Babel-плагін `NEXT_PUBLIC_*` → `EXPO_PUBLIC_*`. Заборонені імпорти зупиняють Metro (перевірено пробним файлом з `next/link`). Тест `src/lib/web-shared.test.ts`: `smart-planning`, `guests-api` через мобільний client-api, спільний toast. Тести вебу: мок `matchMedia` у `apps/web/vitest.setup.ts` (тільки тестовий setup) — `mobile:check` зелений. Хук `.githooks/pre-commit` + `core.hooksPath`, правило в `frontend.md`. Додано `zustand`, `babel-preset-expo` (dev) | див. коміт `mobile: 0.4` |
| 2026-11-29 | 0.5 | `app.json` → `app.config.ts` (типізований, тимчасовий package id), запобіжник: профілі EAS `preview`/`production` не збираються без `https` у `EXPO_PUBLIC_API_URL`. `apps/mobile/.env` (у git не йде) + `.env.example`. Прод-API — `https://nitka-api.onrender.com`. Перевірено: апка в емуляторі через мобільний `client-api` отримала `/api/health` з `http://10.0.2.2:3001`; LAN-адреса `192.168.0.101:3001` відповідає з емулятора (правило брандмауера «NITKA API 3001» уже є). **Знайдено й виправлено регресію 0.4:** `disableHierarchicalLookup` ламав вкладені пакети Expo (`@expo/metro-runtime`), справжній бандл апки не збирався — тепер пакети з веб-файлів резолвляться від імені мобільного файлу (`metro.config.js`), друга копія React/zustand у бандл не потрапляє. **Телефон не перевірено:** dev build на айфон буде тільки на кроці 0.7 — тоді перевірити запит через LAN-IP | див. коміт `mobile: 0.5` |
| 2026-11-29 | 0.6 | API: публічний `GET /api/app/version` (`apps/api/src/app-version/`), значення з env `APP_{IOS,ANDROID}_{MIN,LATEST,STORE_URL}`, дефолти `1.0.0`/`""`, некоректна версія не ламає ендпоінт; тест у `npm test` API; `dist` оновлено (тільки app-version і app.module). Апка: `useVersionCheck` на старті, блокувальний екран «Потрібне оновлення» і підказка «Доступна нова версія fata.studio» (не частіше разу на 3 дні). Час показу підказки — у `expo-secure-store` через `src/lib/storage.ts` (бібліотека зі списку, знадобиться на 1.2; окреме сховище не додавали). Перевірено підміною env на емуляторі: required → блокувальний екран, кнопка відкриває стор; optional → підказка, після закриття при перезапуску не показується; API вимкнено → апка відкривається. **Тексти екрана й підказки — мої, в адаптиві їх немає: глянь і поправ, якщо треба.** Стилі — на кроці 1.1 | див. коміт `mobile: 0.6` |
| 2026-11-29 | 0.7 | Підготовка без акаунтів: `apps/mobile/eas.json` (development / preview / production, прод-API в env профілів, `appVersionSource: remote`, `autoIncrement`). Власник: акаунтів ще немає, bundle id і тип Apple-акаунта — вирішить пізніше. Список дій для завершення — `RELEASE.md`, розділ 2. Крок `[~]`, далі за згодою власника йдемо в 1.1 (від 0.7 не залежить) | див. коміт `mobile: 0.7` |
| 2026-11-29 | 1.1 | `src/theme/`: кольори (бренд з `globals.scss` + палітра кабінету за частотою в SCSS: фон `#f3f3f3`, картки білі, рамки `#ebe5d4`, приглушений текст `#7f8791`, помилка `#e11d48`), відступи, радіуси, motion з `_motion.scss` + пружини, типографіка (title/heading/body/label/caption/button). `--font-sans` виявився **Montserrat** — `@expo-google-fonts/montserrat`. **Akzidenz не вбудовано**: ліцензія на апку не з'ясована, тимчасово Montserrat того ж накреслення (`DECISIONS.md` №8, питання до мене). `Text` у `src/ui`, `CabinetNavIcon` (13 іконок, згенеровано з веб-файлу) на `react-native-svg`. Екрани 0.6 переведено на токени. `@/theme` не реекспортує `motion` (Reanimated ламає Jest). Перевірено: шрифт і фон в емуляторі. Заодно прибрав шум у `apps/api/dist/*.d.ts`, який лишився від перезбірки на 0.6 (не комітився). **Екрани оновлення після переходу на токени наживо не перезнімав** | див. коміт `mobile: 1.1` |
| 2026-11-30 | 1.2 | `src/lib/auth-store.ts` — контракт вебу (`login`/`register`/`logout`/`restoreSession`/`hydrated`), сесія в `expo-secure-store` окремими ключами; **відмінність від вебу**: без мережі на старті сесія не стирається (офлайн-запуск), стирається лише при відмові сервера. `client-api.ts`: Bearer, один рефреш при 401 (спільний для паралельних запитів), невдалий рефреш = вихід, тексти помилок як у вебі. Toast — спільний з вебом. TanStack Query (`src/lib/query-client.ts`): `focusManager` + `AppState`, кеш чиститься при виході. Splash тримається до шрифтів і `hydrate()`. Тести: 6 на сесію, 5 на клієнт (Jest-мок SecureStore у `__mocks__`, перенаправлення `expo/virtual/env` для веб-файлів). Запуск в емуляторі ок; «сесія жива після перезапуску» наживо — разом із входом на 1.3 | див. коміт `mobile: 1.2` |
| 2026-11-30 | 1.3 | Екран входу за `login-form.tsx` + `login.scss` (мобільна колонка): лого, заголовок, поля email/пароль з показом пароля, «Забули пароль?», «Увійти», «або», Google, «Зареєструватися». Примітиви `Button`, `TextInput`, `Field`, `ToastViewport`, `BrandLogo` (каталог — `DESIGN-SYSTEM.md`). `react-native-keyboard-controller` (`KeyboardAwareScrollView`), `textContentType`/`autoComplete` для автозаповнення паролів. Маршрути: `(auth)` / `(cabinet)` через `Stack.Protected` за сесією. **Відхилення від вебу (до 2.1):** «Забули пароль?» і «Зареєструватися» відкривають сайт (`EXPO_PUBLIC_SITE_URL`, `getSiteUrl()` з веб-`site.ts`); непідтверджений email — повторний лист + тост «Підтвердь email» замість екрана `/confirm-email`; кнопка «Увійти» неактивна, доки поля не заповнені (у вебі — валідація браузера). Google — тост, як у вебі (питання про Google-вхід зняте). Тимчасовий домашній екран з «Вийти з акаунту» — до 1.4. Maestro `e2e/auth/login.yaml`: вхід → перезапуск (сесія жива, хвіст 1.2) → вихід — пройдено; `smoke.yaml` оновлено. Знайдено: у Maestro на Windows кирилиця у флоу ламається, `takeScreenshot` лише в межах `--test-output-dir`; Reanimated у Jest — власний мок. **Потрібна перевірка на айфоні:** автозаповнення пароля (Keychain), клавіатура не перекриває поля, тост свайпом угору — після 0.7 | див. коміт `mobile: 1.3` |
| 2026-11-30 | 1.4 | Таби `(cabinet)/(tabs)`: Огляд, Завдання, Гості, Бюджет + «Ще» (власний `CabinetTabBar` за `cabinet-bottom-nav.tsx`). «Ще» — `Sheet` на `@gorhom/bottom-sheet` зі списком `cabinet-more-menu.tsx`; пункт пушить екран у native stack `(cabinet)`, без нижнього меню, як у вебі. Шапки `PageHeader` / `BackTitle`; Огляд — лого + дзвіночок (заглушка, 2.7); меню профілю не робимо (на мобілці у вебі приховане), «Вийти з акаунту» — у заглушці Налаштувань. Усі розділи — заглушки з шапкою. **Відхилення від вебу:** стрілка «назад» на розділах з «Ще» повертає до табів (у вебі відкриває меню «Ще») — нативний патерн. Знайдено й виправлено: Expo Router 58 рендерить лише оголошені екрани (`Stack.Screen`/`Tabs.Screen` у layout); типи табів — `expo-router/js-tabs`; `Sheet` — новий екземпляр модалки на кожне відкриття + `onDismiss`, прив'язаний до сесії (інакше запізніле закриття, поки таби «заморожені» під розділом, закривало щойно відкриту шторку); хибне попередження Reanimated + React Compiler (`Dependencies should only be used on the web`) приглушене через `LogBox.ignoreLogs` — його банер перекривав нижнє меню. Maestro: `e2e/cabinet/navigation.yaml` (усі таби, кожен розділ з «Ще», назад через системну «Назад» і стрілку, «Назад» закриває шторку), `login.yaml`, `smoke.yaml` — 3/3 пройдено; спільний вхід — Enter з поля пароля (`hideKeyboard` на Android тисне Back). **Потрібна перевірка на айфоні:** свайп назад з краю, шторка «Ще» (свайп вниз, пружина), безпечні зони таб-бару (home indicator) — після 0.7 | див. коміт `mobile: 1.4` |
