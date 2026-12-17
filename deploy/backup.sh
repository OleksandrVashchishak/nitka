#!/usr/bin/env bash
# Нічний бекап: база (pg_dump -Fc) + фото (uploads). Запускає fata-backup.timer від користувача fata.
# Вручну: sudo -u fata /srv/fata/current/deploy/backup.sh
# Відновлення бази: pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" db-<час>.dump
set -euo pipefail

BASE=/srv/fata
OUT=$BASE/backups
KEEP_DAYS=${KEEP_DAYS:-14}
TS=$(date +%Y%m%d-%H%M)

# Журнал для бота (кнопка «Сервер»): <час>\t<ok|fail>\t<МБ у R2 або ->\t<коментар>
BLOG=$BASE/shared/backups.log
blog() { printf '%s\t%s\t%s\t%s\n' "$(date -Iseconds)" "$1" "$2" "$3" >> "$BLOG" 2>/dev/null || true; }
trap 'blog fail - "backup.sh впав на рядку $LINENO"' ERR

DB=$(grep '^DATABASE_URL=' "$BASE/shared/api.env" | cut -d= -f2-)
mkdir -p "$OUT"
umask 077

# База: спершу в .tmp, щоб недороблений дамп не виглядав як справжній
pg_dump --format=custom --no-owner --no-privileges --dbname="$DB" --file="$OUT/db-$TS.dump.tmp"
pg_restore --list "$OUT/db-$TS.dump.tmp" >/dev/null   # дамп читається
mv "$OUT/db-$TS.dump.tmp" "$OUT/db-$TS.dump"

# Фото користувачів
tar -czf "$OUT/uploads-$TS.tar.gz.tmp" -C "$BASE/shared" uploads
mv "$OUT/uploads-$TS.tar.gz.tmp" "$OUT/uploads-$TS.tar.gz"

# Старі бекапи
find "$OUT" -maxdepth 1 -type f \( -name 'db-*.dump' -o -name 'uploads-*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete
find "$OUT" -maxdepth 1 -type f -name '*.tmp' -mmin +120 -delete

echo "backup ok: db-$TS.dump ($(du -h "$OUT/db-$TS.dump" | cut -f1)), uploads-$TS.tar.gz ($(du -h "$OUT/uploads-$TS.tar.gz" | cut -f1))"

# ---------- Копія поза сервером: Cloudflare R2 ----------
# Ключі — у shared/r2.env (600, не в git): RCLONE_CONFIG_R2_ACCESS_KEY_ID, RCLONE_CONFIG_R2_SECRET_ACCESS_KEY,
# RCLONE_CONFIG_R2_ENDPOINT. Немає файлу — лише локальний бекап.
# Ліміт: якщо разом із новим бекапом у bucket буде > R2_MAX_GB — НЕ вивантажуємо (безкоштовно 10 GB).
# Старі копії в R2 видаляє правило bucket «delete after 30 days».
R2ENV=$BASE/shared/r2.env
[ -f "$R2ENV" ] || { echo "r2: немає $R2ENV — пропускаю копію поза сервером"; blog ok - "лише локально (немає r2.env)"; exit 0; }
set -a; . "$R2ENV"; set +a
# NO_HEAD: rclone 1.60 після PUT робить HEAD ?versionId=…, а R2 відповідає 501 → зайві помилки й повтори
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_CONFIG_R2_ACL=private \
       RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true RCLONE_CONFIG_R2_NO_HEAD=true
REMOTE="r2:${R2_BUCKET:-fata-backups}"
GB=$((1024 * 1024 * 1024))
MAX=$(( ${R2_MAX_GB:-9} * GB ))
FILE_MAX=$((2 * GB))

DB_BYTES=$(stat -c %s "$OUT/db-$TS.dump")
UP_BYTES=$(stat -c %s "$OUT/uploads-$TS.tar.gz")
for b in "$DB_BYTES" "$UP_BYTES"; do
  [ "$b" -le "$FILE_MAX" ] || { echo "❌ r2: файл бекапу > 2 GB — не вивантажую, перевір uploads/базу" >&2; blog fail - "r2: файл > 2 GB"; exit 2; }
done
USED=$(rclone size "$REMOTE" --json | grep -o '"bytes":[0-9]*' | cut -d: -f2)
NEW=$((DB_BYTES + UP_BYTES))
if [ $((USED + NEW)) -gt "$MAX" ]; then
  echo "❌ r2: у bucket $((USED / 1024 / 1024)) MB + новий $((NEW / 1024 / 1024)) MB > ліміт ${R2_MAX_GB:-9} GB — не вивантажую" >&2
  blog fail "$((USED / 1024 / 1024))" "r2: ліміт ${R2_MAX_GB:-9} GB, не вивантажено"
  exit 2
fi

rclone copyto "$OUT/db-$TS.dump" "$REMOTE/db/db-$TS.dump"
rclone copyto "$OUT/uploads-$TS.tar.gz" "$REMOTE/uploads/uploads-$TS.tar.gz"
echo "r2 ok: у bucket тепер ~$(((USED + NEW) / 1024 / 1024)) MB з ліміту ${R2_MAX_GB:-9} GB"
blog ok "$(((USED + NEW) / 1024 / 1024))" "локально + R2"
