#!/usr/bin/env bash
# Задати логін і пароль адміна Umami (замість стандартних admin / umami). Запускати від root:
#   bash /srv/fata/repo/deploy/umami/set-admin.sh
# Пароль питається приховано й нікуди, крім хешу в базі umami, не потрапляє.
set -euo pipefail
read -r -p "Логін для stats.fatastudio.com: " LOGIN
read -r -s -p "Пароль (від 12 символів): " PASS; echo
[ ${#PASS} -ge 12 ] || { echo "Закороткий пароль"; exit 1; }
HASH=$(cd /srv/umami/app && P="$PASS" sudo -u umami --preserve-env=P node -e 'process.stdout.write(require("bcryptjs").hashSync(process.env.P, 10))')
unset PASS
# -c не підставляє :'змінні' — тому SQL через stdin
sudo -u postgres psql -d umami -v ON_ERROR_STOP=1 -q -v login="$LOGIN" -v hash="$HASH" <<'SQL'
update "user" set username = :'login', password = :'hash', updated_at = now() where role = 'admin';
SQL
echo "Готово: вхід на https://stats.fatastudio.com"
