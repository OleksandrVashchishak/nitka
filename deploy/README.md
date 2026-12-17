# Деплой на VPS (fatastudio.com)

План і рішення — [`docs/deploy/VPS-PLAN.md`](../docs/deploy/VPS-PLAN.md).

| Що | Де на сервері |
|----|---------------|
| код (git, лише fetch) | `/srv/fata/repo` |
| релізи | `/srv/fata/releases/<час>-<sha>` |
| активний реліз | `/srv/fata/current` → симлінк |
| секрети API | `/srv/fata/shared/api.env` (600, не в git) |
| змінні вебу | `/srv/fata/shared/web.env` (зразок — `web.env.example`) |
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

## Змінити конфіг на сервері

Файли тут — джерело правди. Після зміни скопіювати на сервер:

```bash
cp deploy/systemd/*.service /etc/systemd/system/ && systemctl daemon-reload
cp deploy/nginx/fatastudio.conf /etc/nginx/sites-available/ && cp deploy/nginx/snippets/* /etc/nginx/snippets/ && nginx -t && systemctl reload nginx
cp deploy/sudoers-fata /etc/sudoers.d/fata && chmod 440 /etc/sudoers.d/fata && visudo -c
```

## Важливо

- API — **один процес** (нагадування й rate limit живуть у пам'яті).
- `prisma db push --accept-data-loss` і `prisma:seed` на проді **не запускати**. Схему тримає `scripts/ensure-schema.cjs` при старті API.
- `api.env` не комітити і не показувати.
