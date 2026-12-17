#!/usr/bin/env bash
# Нічний бекап: база (pg_dump -Fc) + фото (uploads). Запускає fata-backup.timer від користувача fata.
# Вручну: sudo -u fata /srv/fata/current/deploy/backup.sh
# Відновлення бази: pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" db-<час>.dump
set -euo pipefail

BASE=/srv/fata
OUT=$BASE/backups
KEEP_DAYS=${KEEP_DAYS:-14}
TS=$(date +%Y%m%d-%H%M)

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
