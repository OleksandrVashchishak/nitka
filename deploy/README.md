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
