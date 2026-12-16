# Local development (fata.studio)

Прод = Render (`render.yaml`). Локалка = Postgres + Nest API + Next web на хості.

Для агентів: також `.cursor/rules/local-dev.mdc` (alwaysApply).

## Щоденний старт

```bash
npm run api              # http://localhost:3001
npm run web              # http://localhost:3000
npm run local:status     # postgres / api / web
```

| URL | Сервіс |
|-----|--------|
| http://localhost:3000 | web (Next) |
| http://localhost:3001/api/health | api (Nest) |
| localhost:5432 | postgres (`wedding` / `wedding` / `wedding`) |

## Перший сетап

```bash
npm run local:setup
npm run local:install
npm run local:db
npm run local:migrate
npm run local:seed       # опційно
```

### Postgres 16 (раз на машину)

```powershell
winget install PostgreSQL.PostgreSQL.16 --accept-package-agreements --accept-source-agreements --override "--mode unattended --superpassword wedding --serverport 5432 --disable-components stackbuilder"
```

Новий термінал → `npm run local:db && npm run local:migrate`.

Windows service: `postgresql-x64-16`.

## Тестові акаунти (локалка)

Створюються `npm run local:seed` (див. `apps/api/prisma/seed.ts`). Логін — звичайна форма `/login`, пароль хешований як у реальних юзерів; жодного обходу авторизації немає.

| Email | Роль | Пароль |
|-------|------|--------|
| `couple@test.local` | COUPLE (кабінет, з демо-даними) | `demo1234` |
| `upcoming@test.local` | COUPLE (весілля через 150 днів від сиду, партнер не запрошений) | `demo1234` |
| `undecided@test.local` | COUPLE (дату ще не обрано — для e2e `settings/wedding-date.yaml`) | `demo1234` |
| `reviewer2@demo.local` | COUPLE | `demo1234` |
| `admin@nitka.local` | COUPLE | `demo1234` |

- **Вхід (агенту/вручну):** `/login` → email + пароль вище → «Увійти». Якщо `Невірний email або пароль` — спершу `npm run local:seed` (акаунт міг бути відсутній у БД).
- **Вихід:** меню профілю (ініціали справа вгорі) → «Вийти з акаунту».
- Це креди для локальної розробки. Не використовувати в проді; реальні паролі сюди не писати.

## Env

| Файл | Для |
|------|-----|
| `apps/api/.env` | Nest + Prisma |
| `apps/web/.env.local` | Next |
| `.env.example` | шаблон / коментарі |

Створити автоматично: `npm run local:setup`.

Опційно для дебагу Render (логи / деплої з агента): `RENDER_API_KEY` у `apps/api/.env`.
Ключ: [Account Settings → API Keys](https://dashboard.render.com/u/settings#api-keys). У git не комітити.

## npm scripts (корінь)

| Script | Що робить |
|--------|-----------|
| `local:setup` | `.env` файли + перевірка `psql` |
| `local:install` | deps (api з `--include=dev`) |
| `local:db` | role/db `wedding` |
| `local:migrate` | `prisma generate` + `db push` + `ensure-schema` |
| `local:seed` | seed |
| `local:status` | health probes |
| `api` | Nest `--watch` |
| `web` | Next `dev` |

Хелпер: `node scripts/local.cjs <setup|install|db|migrate|seed|status>`.

## Мобілка (Android-емулятор, Maestro)

Для `apps/mobile` (план — `docs/mobileApp/PLAN.md`). Встановлено на цій машині без Android Studio, тільки консольні інструменти.

| Що | Де |
|----|----|
| JDK 17 (Microsoft OpenJDK) | `C:\Program Files\Microsoft\jdk-17.0.21.102-hotspot`, змінна `JAVA_HOME` |
| Android SDK | `%LOCALAPPDATA%\Android\Sdk`, змінна `ANDROID_HOME` |
| у SDK | `platform-tools` (adb), `emulator`, `platforms/android-36`, `build-tools/36.0.0`, образ `system-images/android-36/google_apis/x86_64` |
| Емулятор (AVD) | `fata_pixel` (Pixel 7, Android 16 / API 36) |
| Maestro CLI 2.13.0 | `%LOCALAPPDATA%\maestro\bin`, працює нативно у Windows (WSL не потрібен). Аналітика вимкнена: `MAESTRO_CLI_NO_ANALYTICS=1` |

`platform-tools`, `emulator`, `cmdline-tools\latest\bin` і `maestro\bin` додано в користувацький `PATH`. Після встановлення треба **перезапустити термінал / редактор**, щоб підхопились змінні.

Прискорення — WHPX (Hyper-V уже ввімкнений через WSL/Docker). Перевірка: `emulator -accel-check`.

### Щоденне

```powershell
emulator -avd fata_pixel -gpu host              # з вікном
emulator -avd fata_pixel -gpu host -no-window   # без вікна (агентові досить)
adb wait-for-device; adb devices                # має бути emulator-5554  device
```

`-gpu host` обов'язковий: без нього емулятор малює графіку процесором (SwiftShader) і флоу Maestro йдуть помітно довше (вхід і вихід: 206 с проти 154 с). Якщо все одно повільно, перевір вільну пам'ять: емулятор займає близько 3,5 ГБ.

Скриншот (агент читає його як картинку):

```powershell
adb exec-out screencap -p > apps/mobile/.screenshots/<крок>-<екран>.png
```

У PowerShell 5.1 `>` псує бінарні дані, тому там краще так:

```powershell
adb shell screencap -p /sdcard/s.png; adb pull /sdcard/s.png apps/mobile/.screenshots/<крок>-<екран>.png
```

Maestro-флоу:

```powershell
maestro test apps/mobile/e2e/guests/create-guest.yaml
maestro test apps/mobile/e2e        # усі
```

Перший запуск Maestro після старту емулятора може впасти з `DeviceServerDiedException`, бо драйвер на пристрої не встигає піднятись. Просто запусти ще раз. Логи падінь лежать у `%USERPROFILE%\.maestro\tests\<дата>`.

Апка в емуляторі звертається до API на комп'ютері за адресою `http://10.0.2.2:3001`.

### Апка (`apps/mobile`)

```powershell
npm install --prefix apps/mobile   # раз, після клону / зміни залежностей
cp apps/mobile/.env.example apps/mobile/.env   # раз; адреса API для апки (API.md, розділ 8)
npm run mobile:android             # prebuild + Gradle + встановлення dev build на запущений емулятор
npm run mobile                     # Metro (:8081); апка в емуляторі підключається сама
npm run mobile:check               # tsc + lint + jest мобілки + vitest вебу
```

- Expo Go не використовуємо (нативні бібліотеки), тільки dev build.
- Перезбирати (`mobile:android`) треба тільки після змін нативної частини: нова бібліотека з нативним кодом, `app.json`/плагіни, оновлення Expo SDK. Зміни JS/TS підхоплює Metro.
- Спільний код: мобілка імпортує `apps/web/src/lib` (`docs/mobileApp/DECISIONS.md` №7). Pre-commit хук запускає `mobile:check`, коли в коміті є зміни в `apps/web/src/lib`. Увімкнути раз на клон: `git config core.hooksPath .githooks` (на цій машині вже). Разово пропустити: `git commit --no-verify`.
- Змінив `metro.config.js` / `babel.config.js` — запускай Metro з очищеним кешем: `npm run start --prefix apps/mobile -- --clear` (у `.claude/launch.json` це «mobile-clear»).
- Папка `apps/mobile/android` генерується і лежить у `.gitignore`.
- Якщо апка в емуляторі не бачить Metro: `adb reverse tcp:8081 tcp:8081`.
- «Unable to load script», хоча Metro працює: dev build пам'ятає IP Metro з мережі, де його збирали (після зміни Wi-Fi адреса стара). Без перезбірки: `adb shell "run-as com.anonymous.fatastudio sh -c 'mkdir -p shared_prefs; echo \"<map><string name=\\\"debug_http_host\\\">localhost:8081</string></map>\" > shared_prefs/com.anonymous.fatastudio_preferences.xml'"` (з Git Bash — з `MSYS_NO_PATHCONV=1`). Maestro з `clearState` це стирає — тоді `npm run mobile:android`.
- Перший бандл після старту Metro збирається ~45 с, і апка може не дочекатися: прогрій його (`curl "http://localhost:8081/node_modules/expo-router/entry.bundle?platform=android&dev=true"`) або натисни Reload.
- Емулятор падає одразу після завантаження (код 5, «Change of GLES renderer detected»): запускай з `-gpu host`. `swiftshader_indirect` працює, але так повільно, що System UI зависає.
- Не відкривай `localhost:8081` у браузері: веб-платформа вимкнена (`platforms` в `app.json`).
- Maestro-флоу апки беруть `appId` зі змінної: `maestro test -e APP_ID=com.anonymous.fatastudio apps/mobile/e2e`. Тимчасовий package id, справжній з'явиться на кроці 0.7.

**Довгі шляхи на Windows (обов'язково, інакше Gradle падає).** Нативний код `react-native-worklets` / `reanimated` дає шляхи об'єктних файлів довші за 260 символів. CMake 3.22.1, який AGP бере за замовчуванням, несе ninja 1.10, а той таких шляхів не вміє (помилка `ninja: error: mkdir(...): No such file or directory`). Тому:

1. Довгі шляхи в Windows мають бути ввімкнені (`HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled = 1`, на цій машині вже так).
2. Встановити `sdkmanager "cmake/3.31.6"` (ninja 1.12).
3. У `apps/mobile/android/local.properties` (папка генерується, у git не йде):
   ```
   cmake.dir=C\:\\Users\\<user>\\AppData\\Local\\Android\\Sdk\\cmake\\3.31.6
   ```
   Після `expo prebuild --clean` (або видалення `android/`) цей рядок треба додати знову.

### Новий AVD / нова машина

```powershell
sdkmanager "platform-tools" "emulator" "platforms/android-36" "build-tools/36.0.0" "system-images/android-36/google_apis/x86_64"
avdmanager create avd -n fata_pixel -k "system-images;android-36;google_apis;x86_64" -d pixel_7
```

Нова версія `sdkmanager` приймає шляхи пакетів через `/`, а `avdmanager` — через `;`.

## API notes

- `apps/api/.npmrc` → `omit=dev` (Render). Локально: `npm run local:install`.
- Dev entry: `apps/api` → `npm run start:dev` (читає `.env` через `node --env-file`).
- Після правок у `apps/api/src` — просто зберігай; watch перезбирає.
- Схема: `npm run local:migrate` або `cd apps/api && npx prisma db push`.
