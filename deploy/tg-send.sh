#!/usr/bin/env bash
# Надіслати повідомлення в Telegram-чат адмінів: deploy/tg-send.sh "<текст HTML>"
# Токен і чат — з /srv/fata/shared/bot.env (TG_BOT_TOKEN, TG_CHAT_ID). Немає файлу чи змінних — тихо нічого не робить.
# Ніколи не падає (exit 0) і не чекає довше ~10 с: деплой і бекап від нього не залежать.
# Токен не потрапляє в аргументи процесу (ps) — curl бере URL з stdin (-K -).
BOT_ENV=${BOT_ENV:-/srv/fata/shared/bot.env}
TEXT=${1:-}
[ -n "$TEXT" ] || exit 0
[ -r "$BOT_ENV" ] || exit 0

TOKEN=$(grep -m1 '^TG_BOT_TOKEN=' "$BOT_ENV" 2>/dev/null | cut -d= -f2- | tr -d '"'"'"'[:space:]')
CHAT=$(grep -m1 -E '^TG_(CHAT_ID|OWNER_CHAT_ID)=' "$BOT_ENV" 2>/dev/null | cut -d= -f2- | tr -d '"'"'"'[:space:]')
[ -n "$TOKEN" ] && [ -n "$CHAT" ] || exit 0

# Telegram обмежує повідомлення 4096 символами
TEXT=${TEXT:0:3900}

printf 'url = "https://api.telegram.org/bot%s/sendMessage"\n' "$TOKEN" |
  curl -sS -o /dev/null --max-time 10 -K - \
    --data-urlencode "chat_id=$CHAT" \
    --data-urlencode "parse_mode=HTML" \
    --data-urlencode "disable_web_page_preview=true" \
    --data-urlencode "text=$TEXT" 2>/dev/null || true
exit 0
