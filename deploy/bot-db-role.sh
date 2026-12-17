#!/usr/bin/env bash
# Роль Postgres для бота — лише читання потрібних таблиць. Запускати від root на сервері, повторно — безпечно:
#   bash /srv/fata/repo/deploy/bot-db-role.sh
# Генерує новий пароль і пише BOT_DATABASE_URL (і BOT_UMAMI_DATABASE_URL, якщо є база umami) у /srv/fata/shared/bot.env
# (інші рядки файлу не чіпає). Після запуску: systemctl restart fata-bot.
# Пароль ніде не виводиться і не потрапляє в аргументи процесів (іде в psql через stdin).
set -euo pipefail
DB=${DB:-wedding}
ENV_FILE=/srv/fata/shared/bot.env

PW=$(openssl rand -hex 24)
sudo -u postgres psql -q -v ON_ERROR_STOP=1 -d "$DB" >/dev/null <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fata_bot') THEN CREATE ROLE fata_bot LOGIN; END IF;
END \$\$;
ALTER ROLE fata_bot WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE CONNECTION LIMIT 10 PASSWORD '$PW';
ALTER ROLE fata_bot SET default_transaction_read_only = on;
ALTER ROLE fata_bot SET statement_timeout = '10s';
GRANT CONNECT ON DATABASE $DB TO fata_bot;
GRANT USAGE ON SCHEMA public TO fata_bot;
-- Лише колонки, які бот рахує/показує: без хешів пароля, токенів, даних гостей і вмісту сайтів
REVOKE ALL ON users, weddings, guests, wedding_websites, user_activity_days, contact_messages,
  push_devices, wedding_members FROM fata_bot;
GRANT SELECT (id, name, email, google_id, email_verified_at, role, blocked, created_at, last_login_at) ON users TO fata_bot;
GRANT SELECT (id, user_id, referral_source, date, city) ON weddings TO fata_bot;
GRANT SELECT (id, wedding_id, created_at, rsvp_status, responded_at) ON guests TO fata_bot;
GRANT SELECT (id, wedding_id, slug, published, published_at) ON wedding_websites TO fata_bot;
GRANT SELECT (id, user_id, platform, created_at) ON push_devices TO fata_bot;
GRANT SELECT (user_id, wedding_id) ON wedding_members TO fata_bot;
GRANT SELECT ON user_activity_days, contact_messages TO fata_bot;
SQL

# Umami (відвідування): лише події без IP (Umami їх і не зберігає), домени рефералів і сторінки
HAS_UMAMI=$(sudo -u postgres psql -tAc "select 1 from pg_database where datname = 'umami'" || true)
if [ "$HAS_UMAMI" = 1 ]; then
  sudo -u postgres psql -q -v ON_ERROR_STOP=1 -d umami >/dev/null <<SQL
GRANT CONNECT ON DATABASE umami TO fata_bot;
GRANT USAGE ON SCHEMA public TO fata_bot;
REVOKE ALL ON website, website_event FROM fata_bot;
GRANT SELECT (website_id, domain, created_at, deleted_at) ON website TO fata_bot;
GRANT SELECT (website_id, session_id, visit_id, created_at, url_path, referrer_domain, utm_source, event_type)
  ON website_event TO fata_bot;
SQL
fi

umask 077
touch "$ENV_FILE"
grep -v -E '^BOT_(UMAMI_)?DATABASE_URL=' "$ENV_FILE" > "$ENV_FILE.tmp" || true
printf 'BOT_DATABASE_URL=postgresql://fata_bot:%s@127.0.0.1:5432/%s\n' "$PW" "$DB" >> "$ENV_FILE.tmp"
[ "$HAS_UMAMI" = 1 ] && printf 'BOT_UMAMI_DATABASE_URL=postgresql://fata_bot:%s@127.0.0.1:5432/umami\n' "$PW" >> "$ENV_FILE.tmp"
mv "$ENV_FILE.tmp" "$ENV_FILE"
chown fata:fata "$ENV_FILE"
chmod 600 "$ENV_FILE"
echo "fata_bot: роль готова, URL бази записано в $ENV_FILE (umami: ${HAS_UMAMI:-немає})"
