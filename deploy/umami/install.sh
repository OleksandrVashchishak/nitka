#!/usr/bin/env bash
# Umami (аналітика відвідувань) на тому ж VPS. Запускати від root:
#   bash /srv/fata/repo/deploy/umami/install.sh [версія]
# Повторний запуск = оновлення до вказаної версії (база й секрети лишаються).
# Слухає лише 127.0.0.1:3010; назовні — через nginx (deploy/nginx/stats.fatastudio.conf).
set -euo pipefail

VERSION=${1:-v3.5.1}
HOME_DIR=/srv/umami
APP=$HOME_DIR/app
ENV_FILE=$HOME_DIR/.env

id umami >/dev/null 2>&1 || useradd --system --home-dir "$HOME_DIR" --create-home --shell /usr/sbin/nologin umami

# Окрема роль і база: Umami не бачить базу fata.studio
if ! sudo -u postgres psql -tAc "select 1 from pg_roles where rolname='umami'" | grep -q 1; then
  PW=$(openssl rand -hex 24)
  sudo -u postgres psql -q -c "create role umami login password '$PW'"
  sudo -u postgres psql -q -c "create database umami owner umami"
  umask 077
  cat > "$ENV_FILE" <<EOF
DATABASE_URL=postgresql://umami:$PW@127.0.0.1:5432/umami
APP_SECRET=$(openssl rand -hex 32)
PORT=3010
HOSTNAME=127.0.0.1
DISABLE_TELEMETRY=1
DISABLE_UPDATES=1
# Не «script.js» від umami — блокувальники реклами його ріжуть
TRACKER_SCRIPT_NAME=s.js
EOF
  chown umami:umami "$ENV_FILE"
fi

rm -rf "$APP.new"
sudo -u umami git clone -q --depth 1 --branch "$VERSION" https://github.com/umami-software/umami.git "$APP.new"
cd "$APP.new"
sudo -u umami cp "$ENV_FILE" .env
# Umami вимагає точну версію pnpm (engines.pnpm) — беремо саме її
PNPM_V=$(node -p 'const p=require("./package.json");(p.engines&&p.engines.pnpm)||(p.packageManager||"pnpm@9").split("@")[1]')
PNPM="npx -y pnpm@$PNPM_V"
sudo -u umami -H $PNPM install --frozen-lockfile --reporter=silent
sudo -u umami -H env NODE_OPTIONS=--max-old-space-size=3072 $PNPM run build

systemctl stop umami 2>/dev/null || true
rm -rf "$APP.old"; [ -d "$APP" ] && mv "$APP" "$APP.old"
mv "$APP.new" "$APP"

cp /srv/fata/repo/deploy/systemd/umami.service /etc/systemd/system/umami.service
sed -i 's/\r$//' /etc/systemd/system/umami.service
systemctl daemon-reload
systemctl enable --now umami
for _ in $(seq 1 30); do curl -fsS -o /dev/null http://127.0.0.1:3010/api/heartbeat && break; sleep 2; done
curl -fsS http://127.0.0.1:3010/api/heartbeat && echo && echo "umami $VERSION ok"
rm -rf "$APP.old"
