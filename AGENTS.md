# Agent notes — fata.studio (wedding)

## Run locally

Follow **`.cursor/rules/local-dev.mdc`** and **`scripts/LOCAL.md`**.

Short version (already set up on this machine):

```bash
npm run api    # :3001
npm run web    # :3000
npm run local:status
npm run mobile          # Metro для apps/mobile (:8081)
npm run mobile:android  # зібрати й поставити dev build на емулятор
npm run mobile:check    # tsc + lint + jest мобілки + vitest вебу
```

First-time / new machine: `local:setup` → `local:install` → `local:db` → `local:migrate` → `api` + `web`.

## Візуальна перевірка сторінок (кабінет)

Коли правиш UI кабінету (`apps/web`), перевір сторінку наживо в браузері, не лише по коду.

1. Переконайся, що `api` + `web` підняті (`npm run local:status`).
2. Якщо треба залогінитись — тестовий акаунт із сиду: `/login` → `couple@test.local` / `demo1234` → «Увійти». Повний список акаунтів і креди — у `scripts/LOCAL.md` («Тестові акаунти»). Якщо `Невірний email або пароль` — спершу `npm run local:seed`.
3. Відкрий потрібну сторінку (напр. `/support`), зроби скриншот. Для звірки з макетом виставляй ту саму ширину, що в дизайні (зазвичай 1440).
4. Вихід: меню профілю (ініціали справа вгорі) → «Вийти з акаунту».

Логін — звичайна форма; жодних бекдорів / обходу авторизації в код не додавати (навіть у dev — ризик, що доживе до проду).

## Git: після кожної задачі — коміт і пуш

Рішення власника (2026-12-03). Агент сам, не чекаючи прохання, після кожної завершеної задачі, що змінила файли:

1. комітить лише свої файли (чужі незакомічені зміни не чіпати, секрети не комітити);
2. зливає в `main` (`git fetch`, `git rebase origin/main`, `git merge --ff-only`) і пушить `main`;
3. у відповіді пише, що запушено (хеш коміту).

Не пушити, якщо перевірки не пройшли, задача не доведена до кінця або є конфлікт, — тоді сказати, що саме заважає. Без `--force` і `--no-verify`. Пам'ятати: пуш у `main` сам деплоїться на прод (GitHub Actions → VPS, `deploy/README.md`), тож зміни вебу й API одразу йдуть у прод.

## Do not

- Do not invent a container-based local workflow for this repo.
- In `apps/mobile` add packages with `npx expo install <pkg>`, not `npm install <pkg>`. Mobile docs and rules: `docs/mobileApp/` (start with `README.md`).

## Prod

Усі сервіси, акаунти, аналітика й моніторинг (Umami, GA4, Sentry, Telegram-бот, UptimeRobot, R2…) і щотижневий огляд — **`docs/SERVICES.md`**. Питання «що в нас є для аналітики / які сервіси» — звідти.

VPS Contabo `85.208.51.220`, домен **fatastudio.com** (сайт) + **api.fatastudio.com** (API для вебу й мобілки). nginx + systemd (`fata-api`, `fata-web`) + Postgres на тому ж сервері. Деплой — автоматично з `main` через GitHub Actions. Як усе влаштовано, логи, бекапи, відкат — `deploy/README.md`; історія переїзду — `docs/deploy/VPS-PLAN.md`.

API в проді: `npm run build` (`prisma generate && nest build`) → `npm run start:prod` (`scripts/start-prod.js`: `ensure-schema` → `dist/main.js`). `prisma db push` і `prisma:seed` на проді не запускати.
