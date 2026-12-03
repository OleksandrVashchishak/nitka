# Розробка на Маку — `apps/mobile`

Другий розробник працює на macOS. Він перевіряє апку на iOS (симулятор і справжній айфон) і паралельно робить окремі кроки плану. Решту кроків веде основна машина (Windows, Android-емулятор).

Агенту на Маку: спершу цей файл, потім звичайний порядок з [README.md](README.md) («Як агенту почати сесію»). Усі правила з `DEV-RULES.md`, `TESTING.md` (зокрема «Економний режим») і `.claude/rules/mobile.md` діють і тут.

---

## 1. Хто що робить

| Мак (iOS) | Основна машина (Windows, Android) |
|---|---|
| **M1.** Розгортання на Маку і перший iOS dev build у симуляторі (розділ 2–3) | **2.3** Розумне планування |
| **M2.** Перевірка на айфоні всього, що стоїть `[~]` з поміткою «потрібна перевірка на айфоні»: 1.3 вхід, 1.4 каркас кабінету, 1.6 форма гостя, 2.1 реєстрація, 2.2 Огляд (2.2a–c) | **2.4** Завдання (той самий рядок задачі, меню відповідального й форма, що в 2.2c) |
| **2.9** Підтримка й Відгуки — перший власний крок, щоб освоїти правила | **2.7** Сповіщення в апці |
| **2.6** Налаштування (видалення акаунту — вимога Apple, експорт через «Поділитися») | **2.10** Розділи поза першою версією |
| **0.7** EAS і акаунти — коли власник вирішить bundle id і Apple Developer (`RELEASE.md`) | **2.5** Бюджет (передано з Мака 2026-12-03) |
| iOS-частина **2.8** Пуші (APNs, дозвіл, тап по пушу) | **2.11** Полірування (після того, як обидві гілки злиті, разом із 2.15) |
| | Android-частина **2.8** Пуші |
| | **2.12** Мої підрядники, **2.13** План дня, **2.14** Дошка натхнення (перед 2.11) |
| **2.15** Розсадка — входить у реліз (передано 2026-12-03); спершу розбити на підкроки: візард → перегляд → редагування → модалки → PDF і «Дизайн»; усі функції вебу | **2.16** Сайт-запрошення з повним редактором (перед 2.11) |

Чому так: 2.3 → 2.4 тягнуть код, щойно написаний на основній машині (задачі на Огляді). 2.6 і 2.9 від нього не залежать: свої екрани, свої веб-шари (`components/settings/*`, `contact-api.ts`), а форми й списки будуються за готовими патернами зрізу (`.claude/rules/mobile.md`).

## 2. Розгортання на macOS

Розділ 2 і збірку для симулятора з розділу 3 перевірено на Маку 2026-12-02 (M1 Pro, macOS 27.2.1, Xcode 27.2, iPhone 17 / iOS 27.2); справжній айфон — ще ні (M2). Якщо щось не так, виправ інструкцію тут і запиши в Журнал.

### 2.1 Інструменти

| Що | Як |
|---|---|
| Xcode (свіжий з App Store) + iOS Simulator | у грудні 2026 App Store вимагає macOS 26.6+ (інакше «can't be installed»), тож спершу онови систему; після встановлення: `sudo xcode-select -s /Applications/Xcode.app` і `xcodebuild -runFirstLaunch` |
| Command Line Tools | `xcode-select --install` |
| Homebrew | https://brew.sh |
| Node 22 (на основній машині v22.13.1) | `brew install node@22` або nvm. Якщо вже стоїть інший `node` з Homebrew: встановлення пакетів може оновити спільні бібліотеки (simdjson, icu4c), і старий Node перестане запускатися. Тоді `brew unlink node && brew link --overwrite node@22` |
| CocoaPods | ставить Expo сам під час `expo run:ios`; якщо ні — `brew install cocoapods` |
| Watchman (швидший Metro) | `brew install watchman` |
| Postgres 16 | `brew install postgresql@16 && brew services start postgresql@16` (або Postgres.app) |
| iOS Simulator (якщо `xcrun simctl list runtimes` порожній) | `xcodebuild -downloadPlatform iOS`, кілька ГБ. Потрібен звичайний Wi-Fi: через точку доступу телефона завантаження стояло на «Preparing to download». Після «Done» може початися другий варіант тієї ж версії (ще 8 ГБ): якщо `xcrun simctl list runtimes` уже показує iOS, його можна зупинити |
| Java 17 (потрібна Maestro) | `brew install openjdk@17`, перед запуском Maestro: `export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home PATH=/opt/homebrew/opt/openjdk@17/bin:$PATH` |
| Maestro | `curl -Ls "https://get.maestro.mobile.dev" \| bash` |

### 2.2 Доступ до GitHub і клон

Репозиторій приватний: `github.com/OleksandrVashchishak/nitka`.

1. **Доступ.** Власник додає GitHub-акаунт розробника: репозиторій → Settings → Collaborators → Add people. Розробник приймає запрошення з листа або на github.com/notifications. Без цього клон не пройде (`Repository not found`).
2. **Вхід з Мака — через GitHub CLI (HTTPS), рекомендовано.** SSH-ключі не потрібні:
   ```bash
   brew install gh
   gh auth login        # GitHub.com → HTTPS → Yes (authenticate Git) → Login with a web browser
   gh auth status       # має показати «Logged in to github.com»
   ```
   `gh` сам налаштує git, і `git pull` / `git push` працюватимуть без пароля.
3. **Ім'я й пошта для комітів** (свої, не власника):
   ```bash
   git config --global user.name "Ім'я Прізвище"
   git config --global user.email "пошта@з-github"
   ```
4. **Клон:**
   ```bash
   mkdir -p ~/Projects && cd ~/Projects
   gh repo clone OleksandrVashchishak/nitka wedding
   cd wedding
   git config core.hooksPath .githooks
   ```

**Якщо доступу немає — агент не чекає й не повторює, а каже людині, що зробити.** Команди з інтерактивним входом (`gh auth login`, `git push` без входу) агентом не запускаються у фоні: вони чекають введення й «висять». Перед клоном агент перевіряє `gh auth status`, а кожну мережеву git-команду запускає з тайм-аутом. Що бачимо → що каже людині:

| Симптом | Причина | Що сказати людині |
|---|---|---|
| `gh auth status` → «You are not logged into any GitHub hosts» | не виконано вхід | «Відкрий Термінал, встав `gh auth login`, обери GitHub.com → HTTPS → Yes → Login with a web browser, введи код у браузері й увійди у свій GitHub. Напиши, коли готово» |
| `Repository not found` / `Could not resolve to a Repository` при клоні | акаунт не доданий у репозиторій або запрошення не прийняте | «Попроси власника додати твій GitHub-логін <логін з `gh api user -q .login`> у Collaborators, потім прийми запрошення на github.com/notifications» |
| `Permission denied (publickey)` | клон через SSH без ключа | клонувати через `gh repo clone` (HTTPS) або налаштувати SSH нижче |
| `remote: Permission to … denied` при `git push` | доступ лише на читання | «Попроси власника дати права Write у Collaborators» |
| команда не відповідає понад хвилину | чекає логін / пароль | перервати, перевірити `gh auth status`, далі як у першому рядку |

Поки доступу немає, агент робить те, що від GitHub не залежить: встановлює інструменти (розділ 2.1), Postgres, Xcode.

**Якщо все ж SSH** (замість п. 2): `ssh-keygen -t ed25519 -C "пошта"` (Enter на всі питання), `pbcopy < ~/.ssh/id_ed25519.pub`, вставити ключ на github.com → Settings → SSH and GPG keys → New SSH key, перевірити `ssh -T git@github.com`, клонувати `git clone git@github.com:OleksandrVashchishak/nitka.git wedding`.

### 2.3 База даних

`npm run local:db` уміє заходити в Postgres як `postgres/wedding`, `postgres/postgres` або `wedding/wedding`. У Homebrew-Postgres суперкористувач — твій macOS-логін, а не `postgres`, тому роль `wedding` створи один раз вручну:

```bash
psql postgres -c "CREATE ROLE wedding LOGIN PASSWORD 'wedding' SUPERUSER;"
psql postgres -c "CREATE DATABASE wedding OWNER wedding;"
```

Далі `local:db` побачить роль `wedding` і пройде.

### 2.4 Проєкт

З кореня репозиторію (хук `core.hooksPath` уже ввімкнено в 2.2):

```bash
npm run local:setup                   # .env для api і web
npm run local:install                 # залежності (api з --include=dev)
npm run local:db
npm run local:migrate
npm run local:seed                    # тестові акаунти, див. scripts/LOCAL.md
npm run api                           # :3001, окремий термінал
npm run web                           # :3000, окремий термінал
npm run local:status
```

**Увага, macOS: одразу після `local:install` (і після кожного `npm install` в `apps/api`) відновити Prisma й Nest CLI, до `local:migrate` і `npm run api`.** Postinstall `apps/api/scripts/install-prisma-shim.cjs` пише файл у `node_modules/.bin/prisma` і `.bin/nest`. На macOS це символічні посилання, тож перезаписується сам CLI, і `prisma generate` запускає себе нескінченно (тисячі процесів). Скрипт не змінювали: він потрібен для Render, рішення за власником. Обхід (репозиторій не змінюється):

```bash
cd apps/api
rm -rf node_modules/prisma node_modules/@nestjs/cli node_modules/.bin/prisma* node_modules/.bin/nest*
npm install --include=dev --ignore-scripts
head -c 100 node_modules/prisma/build/index.js   # не має бути require(".../prisma-shim.cjs")
```

`npm run api` перезбирає `apps/api/dist`, який лежить у git, тому `git status` показує там багато змін. Їх не комітити (`git add` лише конкретних шляхів).

Тестові акаунти й паролі — `scripts/LOCAL.md`, «Тестові акаунти»: `couple@test.local` (весілля вже минуло) і `upcoming@test.local` (весілля попереду). У доки й код паролі не копіювати.

### 2.5 Апка

```bash
npm install --prefix apps/mobile
cp apps/mobile/.env.example apps/mobile/.env
```

У `apps/mobile/.env` для iOS-симулятора — `localhost`: симулятор ходить у мережу Мака, а `10.0.2.2` працює лише в Android-емуляторі.

```
EXPO_PUBLIC_API_URL=http://localhost:3001
EXPO_PUBLIC_SITE_URL=http://localhost:3000
```

Для справжнього айфона в тій самій Wi-Fi — IP Мака (`ipconfig getifaddr en0`), наприклад `http://192.168.0.120:3001`. Змінив `.env` — перезапусти Metro з `--clear`.

## 3. iOS dev build

Expo Go не підходить (нативні бібліотеки), тільки dev build.

**Bundle id.** В `app.config.ts` для iOS його ще немає: справжній погоджує власник на кроці 0.7, і змінити його після релізу неможливо. Для локальної збірки додай тимчасовий, такий самий, як Android `package`:

```ts
ios: {
  icon: "./assets/expo.icon",
  // Тимчасовий id, справжній погоджуємо на кроці 0.7 (змінити після релізу неможливо).
  bundleIdentifier: "com.anonymous.fatastudio",
},
```

Це перша правка кроку M1, окремий коміт `mobile: M1 тимчасовий bundle id для iOS`.

**Симулятор:**

```bash
cd apps/mobile
npx expo run:ios            # prebuild + pod install + Xcode-збірка + встановлення в симулятор
npx expo start              # далі щодня тільки Metro
```

Якщо `pod install` падає з `Unicode Normalization not appropriate for ASCII-8BIT` (буває, коли збірку запускає агент: його оболонка без UTF-8), запусти з `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npx expo run:ios`.

Перезбирати (`expo run:ios`) треба лише після змін нативної частини: нова бібліотека з нативним кодом, плагіни в `app.config.ts`, оновлення SDK. Папка `apps/mobile/ios` генерується, руками її не правити.

Якщо після «Build Succeeded» `expo run:ios` падає на `osascript … System Events`, термінал (чи агент) не має дозволу macOS на автоматизацію. Апка вже встановлена: запусти `npx expo start --dev-client` і відкрий її в симуляторі.

**Справжній айфон без платного акаунта.** `npx expo run:ios --device`, айфон підключено кабелем. Xcode попросить Apple ID: підійде безкоштовний (Personal Team), але профіль живе 7 днів, далі збірку треба повторити. На айфоні: Налаштування → Конфіденційність і безпека → Режим розробника. Платний Apple Developer і EAS (`eas build --profile development --platform ios`) потрібні вже для кроку 0.7 і TestFlight (`RELEASE.md`).

**Скриншот симулятора** (агент читає його як картинку):

```bash
xcrun simctl io booted screenshot apps/mobile/.screenshots/<крок>-<екран>.png
```

**Maestro на iOS** працює лише із симулятором, не з айфоном:

```bash
maestro test --test-output-dir apps/mobile/.screenshots \
  -e APP_ID=com.anonymous.fatastudio -e TEST_EMAIL=... -e TEST_PASSWORD=... \
  apps/mobile/e2e/overview/overview-pre.yaml
```

Флоу писалися під Android: якщо крок на iOS поводиться інакше (клавіатура, `back`, системні шторки), зроби флоу сумісним з обома платформами (приклад: після входу iOS показує системне вікно «Save Password?», яке перекриває екран) або винеси відмінність у `runFlow` з умовою `platform`. Правила з `TESTING.md` (без кирилиці у флоу, `testID`, унікальні цифрові мітки) лишаються.

## 4. Перевірка на айфоні (крок M2)

Для кожного кроку зі списку в розділі 1 пройди те, що записано в Журналі `PLAN.md` після «потрібна перевірка на айфоні», плюс загальний список з `TESTING.md`, розділ 6. Результат — коротко в Журнал:

- усе добре → постав кроку `[x]` і напиши «iOS перевірено на <модель>, iOS <версія>»;
- знайшов проблему → виправ у межах того кроку (окремий коміт `mobile: <крок> iOS: <що>`), або, якщо це велике, — у «Відкриті питання».

Скриншоти iOS порівнюй з адаптивом вебу на 375, так само як Android.

## 5. Як працювати разом

**Гілки.** Кожна машина працює у своїй гілці й зливає готовий крок у `main`:

```bash
git switch -c mac/2.9-support      # Мак
# ... крок, коміти mobile: 2.9 ...
git fetch && git rebase origin/main
git switch main && git merge --ff-only mac/2.9-support && git push
```

Основна машина робить так само (`win/<крок>`). Перед новим кроком — `git pull` у `main`. Після кожної задачі агент сам комітить, зливає в `main` і пушить, не чекаючи прохання (умови — `AGENTS.md`, «Git: після кожної задачі»; Render деплоїть з `main` веб і API).

**Спільні файли — де будуть конфлікти:**

| Файл | Правило |
|---|---|
| `docs/mobileApp/PLAN.md` | статус свого кроку й свій рядок у Журналі; Журнал лише дописувати в кінець |
| `docs/mobileApp/DESIGN-SYSTEM.md` | нові рядки каталогу — лише в кінець своєї таблиці |
| `src/theme/colors.ts`, `typography.ts`, `motion.ts` | нові токени лише дописувати в кінець об'єкта, наявні не перейменовувати й не міняти |
| `src/ui/*`, `src/components/cabinet/*` (спільні примітиви) | новий проп — можна, сумісно; змінити поведінку чи вигляд наявного — тільки після домовленості з іншою машиною (через власника) |
| `src/app/**/_layout.tsx`, `cabinet-nav.ts` | маршрут свого розділу вже є заглушкою — заміни лише її (`src/app/(cabinet)/...`), layout не чіпай |
| `apps/web/src/lib/*` | веб-шари спільні з вебом і мобілкою; міняти тільки сумісно, хук проганяє `mobile:check` |
| `apps/api/prisma/seed.ts` | нові демо-дані — окремою функцією, наявні не міняти |

**Перевірка чужої платформи.** Свої екрани Мак перевіряє на iOS. Android-регресію всіх флоу проганяє основна машина в кінці фази (`TESTING.md`, «Економний режим»), так само Мак — iOS-регресію.

## 6. Що лишається за власником

- Bundle id / package і Apple Developer (`RELEASE.md`, «Що лишилось для кроку 0.7»).
- Відкриті питання з `PLAN.md`.
