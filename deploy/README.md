# Деплой на VPS (fatastudio.com)

План і рішення — [`docs/deploy/VPS-PLAN.md`](../docs/deploy/VPS-PLAN.md).

| Що | Де на сервері |
|----|---------------|
| код (git, лише fetch) | `/srv/fata/repo` |
| релізи | `/srv/fata/releases/<час>-<sha>` |
| активний реліз | `/srv/fata/current` → симлінк |
| секрети API | `/srv/fata/shared/api.env` (600, не в git) |
| змінні вебу | `/srv/fata/shared/web.env` (зразок — `web.env.example`) |
| вхід через Google | [`docs/deploy/GOOGLE-AUTH.md`](../docs/deploy/GOOGLE-AUTH.md) |
| фото користувачів | `/srv/fata/shared/uploads` (симлінк з `apps/api/uploads`) |
| сервіси | `fata-api` (:3001), `fata-web` (:3000), лише 127.0.0.1 |
| nginx | `nginx/fatastudio.conf` + `nginx/snippets/*` |

## Щоденне

```bash
ssh root@85.208.51.220
sudo -u fata /srv/fata/current/deploy/deploy.sh   # задеплоїти main
journalctl -u fata-api -f                          # логи API
journalctl -u fata-web -f                          # логи вебу
systemctl status fata-api fata-web
```

Відкат вручну: `ln -sfn /srv/fata/releases/<попередній> /srv/fata/current && systemctl restart fata-api fata-web`.

## Автодеплой

Пуш у `main` → GitHub Actions (`.github/workflows/deploy-vps.yml`) → SSH `fata@` ключем із секрету `VPS_DEPLOY_KEY`.
На сервері цей ключ має примусову команду (`authorized_keys`: `command="…/remote-deploy.sh",restrict`) — він уміє лише задеплоїти `main`, без консолі й тунелів.
Зміни лише в `docs/`, `*.md`, `apps/mobile/` деплой не запускають. Вручну — Actions → Deploy to VPS → Run workflow.

## Бекапи

`fata-backup.timer` щоночі о 03:30 → `deploy/backup.sh`: `pg_dump -Fc` + архів `uploads/` у `/srv/fata/backups`, зберігаються 14 днів.

```bash
systemctl start fata-backup.service && journalctl -u fata-backup -n 5   # бекап зараз
ls -lh /srv/fata/backups
# Відновити базу (УВАГА: перезаписує дані):
systemctl stop fata-api
sudo -u fata bash -c 'pg_restore --clean --if-exists --no-owner -d "$(grep ^DATABASE_URL= /srv/fata/shared/api.env | cut -d= -f2-)" /srv/fata/backups/db-<час>.dump'
systemctl start fata-api
# Фото: tar -xzf /srv/fata/backups/uploads-<час>.tar.gz -C /srv/fata/shared
```

Бекапи поки лише на цьому ж сервері — копія поза ним (етап 7 плану) ще не налаштована.

## Telegram-бот (`apps/bot`, сервіс `fata-bot`)

План і що вміє — [`docs/deploy/TELEGRAM-BOT.md`](../docs/deploy/TELEGRAM-BOT.md). Пише в один чат (група адмінів), усе інше ігнорує. У базі лише читає (роль `fata_bot`, тільки потрібні колонки), на сервері нічого не змінює.

| Що | Де |
|----|----|
| секрети | `/srv/fata/shared/bot.env` (600): `TG_BOT_TOKEN`, `TG_CHAT_ID`, `BOT_DATABASE_URL` |
| стан (що вже сповіщено) | `/srv/fata/shared/bot-state.json` |
| журнал деплоїв / бекапів | `shared/deploys.log` (пише `deploy.sh`), `shared/backups.log` (пише `backup.sh`) |
| код | `/srv/fata/bot-current` → останній реліз, де бот зібрався |
| push з bash | `deploy/tg-send.sh "<html>"` — без `bot.env` тихо нічого не робить |
| падіння api/web/backup | `OnFailure=fata-alert@%N.service` → `deploy/alert-failed.sh` |

```bash
journalctl -u fata-bot -f                 # логи бота
systemctl restart fata-bot                # після зміни bot.env
bash /srv/fata/repo/deploy/bot-db-role.sh # заново створити роль fata_bot / новий пароль у bot.env
```

Деплой збирає бота разом із сайтом, але окремо: якщо бот не зібрався чи не стартував, сайт однаково перемикається (у повідомленні про деплой буде ⚠️).
Пороги алертів (необов'язково, у `bot.env`): `ALERT_IP_PER_MIN` (600), `ALERT_5XX_PER_MIN` (30), `ALERT_BANS_PER_HOUR` (20),
`ALERT_FAILED_LOGINS_IP_10M` (10), `ALERT_FAILED_LOGINS_HOUR` (40), `ALERT_UNDEPLOYED_MIN` (25).

Що ще стежить бот сам:
- **коміт у `main` не доїхав на прод** за 25 хв (Actions не запустився / не достукався / обірвався) — бот тримає легке дзеркало `shared/bot-mirror.git` (fetch ключем `github_deploy`, `/srv/fata/repo` не чіпає); коміти лише в `docs/`, `*.md`, `apps/mobile/` ігнорує, як і воркфлоу;
- **заздалегідь**: SSL < 14 днів, бекапу не було > 30 год, R2 заповнено > 80% (не частіше 2 разів на добу);
- **перебір паролів** до кабінету (401/429 на `/api/auth/login` з nginx-логу) і **помилки API/вебу** з journald — зведення раз на годину;
- **Umami** (`BOT_UMAMI_DATABASE_URL`, та сама роль, лише кілька колонок): відвідувачі й конверсія у звітах, переходи в «Звідки приходять», перегляди сайтів-запрошень у «Продукт».
- `/user <email або ім'я>` (або кнопка «🔎 Знайти юзера») — картка юзера: вхід, онбординг, гості, сайт, апка, звернення.

Записати / змінити токен (вводиться наосліп, на екран і в історію не потрапляє):

```bash
umask 077; f=/srv/fata/shared/bot.env; read -rsp 'Токен бота: ' T; echo; touch $f; grep -v '^TG_BOT_TOKEN=' $f > $f.tmp; printf 'TG_BOT_TOKEN=%s\n' "$T" >> $f.tmp; mv $f.tmp $f; chown fata:fata $f; chmod 600 $f; unset T; echo записано
```

Якщо група стала супергрупою (Telegram змінює її id) — у `journalctl -u fata-bot` буде новий id; вписати його в `TG_CHAT_ID` і перезапустити бота.

**Ліміти nginx** (`limit_req`, відповідь 429): сайт 30 запитів/с з IP із запасом 200, API 20/с із запасом 150, вхід (і в суперадмінку)/реєстрація/відновлення пароля 10/хв із запасом 20. Плюс ліміт у самому API: вхід у суперадмінку — 5 спроб за 15 хв з IP, вхід у кабінет — 5 за 15 хв на email і 30 з IP. Сам сервер (SSR) не обмежується. Скільки відрізано — кнопка «🛡 Трафік і атаки».

## Аналітика (Umami, https://stats.fatastudio.com)

- Окремий сервіс `umami` (`/srv/umami`, 127.0.0.1:3010), окрема база й роль `umami`, секрети в `/srv/umami/.env`.
- Трекер на сайті вмикає `NEXT_PUBLIC_UMAMI_WEBSITE_ID` у `shared/web.env` (без нього скрипта немає). Без cookie; адмінку не рахує, токени з посилань вирізає (`apps/web/src/components/analytics-script.tsx`).
- Оновити Umami: `bash /srv/fata/repo/deploy/umami/install.sh v<версія>`. Змінити логін/пароль: `bash /srv/fata/repo/deploy/umami/set-admin.sh`.
- nginx: `deploy/nginx/stats.fatastudio.conf`, сертифікат окремий (`stats.fatastudio.com`).

## Postgres

Налаштування під 8 GB — `deploy/postgres/fata-tuning.conf` → `/etc/postgresql/16/main/conf.d/`. Зміна `shared_buffers` потребує `systemctl restart postgresql` (API й Umami перезапустяться разом). Повільні запити (>500 мс) — у `journalctl -u postgresql@16-main`.

## Помилки (Sentry, https://fata-studio.sentry.io, регіон EU)

- Проєкти: `fata-web`, `fata-api`, `fata-mobile`. DSN: `NEXT_PUBLIC_SENTRY_DSN` у `shared/web.env` (вшивається при збірці → після зміни потрібен деплой), `SENTRY_DSN` у `shared/api.env` (досить `systemctl restart fata-api`), мобілка — `EXPO_PUBLIC_SENTRY_DSN` у `apps/mobile/eas.json`.
- Без IP, cookie, заголовків і тіл запитів; токени з адрес вирізає `apps/web/src/lib/sentry-scrub.ts`. Веб шле через `/monitoring` на нашому домені.
- Source maps поки не вантажаться (потрібен `SENTRY_AUTH_TOKEN` + `SENTRY_ORG=fata-studio`, `SENTRY_PROJECT=fata-web` у `web.env`).

## Змінити конфіг на сервері

Файли тут — джерело правди. Після зміни скопіювати на сервер:

```bash
cp deploy/systemd/*.service /etc/systemd/system/ && systemctl daemon-reload
cp deploy/nginx/fatastudio.conf /etc/nginx/sites-available/ && cp deploy/nginx/snippets/* /etc/nginx/snippets/ && cp deploy/nginx/conf.d/* /etc/nginx/conf.d/ && nginx -t && systemctl reload nginx
cp deploy/sudoers-fata /etc/sudoers.d/fata && chmod 440 /etc/sudoers.d/fata && visudo -c
```

## Важливо

- API — **один процес** (нагадування й rate limit живуть у пам'яті).
- `prisma db push --accept-data-loss` і `prisma:seed` на проді **не запускати**. Схему тримає `scripts/ensure-schema.cjs` при старті API.
- `api.env` не комітити і не показувати.
