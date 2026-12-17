#!/usr/bin/env bash
# Деплой fata.studio на VPS. Запускати від користувача fata:
#   sudo -u fata /srv/fata/current/deploy/deploy.sh        (або з repo/ при першому деплої)
#
# Кожен деплой — окрема папка releases/<час>-<sha>. Поки нова версія збирається,
# працює стара. Перемикання — заміна симлінка current + рестарт сервісів.
# Якщо після рестарту health-check не проходить — повертаємо попередню версію.
set -euo pipefail

BASE=/srv/fata
REPO=$BASE/repo
RELEASES=$BASE/releases
SHARED=$BASE/shared
KEEP=4
BRANCH=${BRANCH:-main}

log() { printf '\n\033[1m[deploy %s]\033[0m %s\n' "$(date +%H:%M:%S)" "$*"; }

# ---------- Telegram і журнал деплоїв (не обов'язкові: без bot.env просто мовчать) ----------
TG_SEND="$(dirname "$(readlink -f "$0")")/tg-send.sh"
notify() { { [ -f "$TG_SEND" ] && bash "$TG_SEND" "$1"; } >/dev/null 2>&1 || true; }
html() { local s=${1//&/&amp;}; s=${s//</&lt;}; printf '%s' "${s//>/&gt;}"; }
SHA="?"; MSG=""
record() { printf '%s\t%s\t%s\t%s\n' "$(date -Iseconds)" "$SHA" "$1" "$MSG" >> "$SHARED/deploys.log" 2>/dev/null || true; }
on_build_fail() {
  record build_failed
  notify "❌ <b>Деплой не зібрався</b> <code>$SHA</code> (рядок $1 deploy.sh)
$(html "$MSG")
Сайт працює на попередній версії."
}

exec 9>"$BASE/.deploy.lock"
flock -n 9 || { echo "Інший деплой уже йде"; exit 1; }
# Позначка для бота: поки вона є, перезапуск сервісів — штатний, не аварія
echo $$ > "$BASE/.deploying"
trap 'rm -f "$BASE/.deploying"' EXIT

log "git fetch ($BRANCH)"
git -C "$REPO" fetch -q origin "$BRANCH"
SHA=$(git -C "$REPO" rev-parse --short "origin/$BRANCH")
MSG=$(git -C "$REPO" log -1 --format=%s "origin/$BRANCH" | tr '\t' ' ')
trap 'on_build_fail $LINENO' ERR
DEST="$RELEASES/$(date +%Y%m%d-%H%M%S)-$SHA"
mkdir -p "$DEST"
git -C "$REPO" archive "origin/$BRANCH" | tar -x -C "$DEST"
log "реліз $DEST"

# ---------- API ----------
log "API: npm ci"
cd "$DEST/apps/api"
npm ci --include=dev --no-audit --no-fund --loglevel=error
log "API: prisma generate + nest build"
rm -rf dist ./*.tsbuildinfo
npm run build --silent
[ -f dist/main.js ] || { echo "❌ немає dist/main.js після збірки"; exit 1; }
rm -rf uploads && ln -s "$SHARED/uploads" uploads

# ---------- WEB ----------
log "WEB: npm ci"
cd "$DEST/apps/web"
npm ci --include=dev --no-audit --no-fund --loglevel=error
log "WEB: next build"
set -a; . "$SHARED/web.env"; set +a
npm run build

# ---------- BOT (необов'язковий: якщо не зібрався — сайт однаково деплоїться) ----------
BOT_OK=0
if [ -d "$DEST/apps/bot" ]; then
  log "BOT: npm ci + build"
  if (cd "$DEST/apps/bot" && npm ci --include=dev --no-audit --no-fund --loglevel=error && npm run build --silent && [ -f dist/main.js ]); then
    BOT_OK=1
  else
    log "⚠️ бот не зібрався — сайт деплоїться далі, бот лишається на попередній версії"
  fi
fi

# ---------- SWITCH ----------
trap - ERR
PREV=$(readlink -f "$BASE/current" 2>/dev/null || true)
switch_to() {
  ln -sfn "$1" "$BASE/current.tmp" && mv -Tf "$BASE/current.tmp" "$BASE/current"
  sudo /usr/bin/systemctl restart fata-api.service fata-web.service
}
healthy() {
  for _ in $(seq 1 45); do
    if curl -fsS -o /dev/null http://127.0.0.1:3001/api/health \
      && curl -fsS -o /dev/null http://127.0.0.1:3000/; then
      return 0
    fi
    sleep 2
  done
  return 1
}

log "перемикаю current → $(basename "$DEST")"
switch_to "$DEST"
if healthy; then
  log "✅ готово: $SHA"
else
  log "❌ health-check не пройшов"
  if [ -n "$PREV" ] && [ -d "$PREV" ]; then
    log "відкат на $(basename "$PREV")"
    switch_to "$PREV"
    if healthy; then
      log "попередня версія працює"
      record rollback
      notify "↩️ <b>Відкат</b>: <code>$SHA</code> не пройшов health-check, повернуто $(basename "$PREV")
$(html "$MSG")"
    else
      log "⚠️ і попередня не відповідає — дивись journalctl -u fata-api -u fata-web"
      record rollback_failed
      notify "🔥 <b>Деплой <code>$SHA</code> зламав сайт, і відкат не допоміг</b>
journalctl -u fata-api -u fata-web"
    fi
  else
    record rollback_failed
    notify "🔥 <b>Деплой <code>$SHA</code> не пройшов health-check</b>, відкочувати нема на що"
  fi
  exit 1
fi

# Бот — окремо від сайту: його збій не відкочує деплой.
BOT_NOTE=""
if [ "$BOT_OK" = 1 ]; then
  ln -sfn "$DEST" "$BASE/bot-current.tmp" && mv -Tf "$BASE/bot-current.tmp" "$BASE/bot-current" || true
  if ! sudo -n /usr/bin/systemctl restart fata-bot.service 2>/dev/null; then
    log "⚠️ fata-bot не перезапустився (юніт не встановлено?)"
    BOT_NOTE="
⚠️ бот не перезапустився"
  fi
elif [ -d "$DEST/apps/bot" ]; then
  BOT_NOTE="
⚠️ бот не зібрався — працює попередня версія"
fi
record ok
notify "🚀 <b>Задеплоєно</b> <code>$SHA</code>
$(html "$MSG")$BOT_NOTE"

# ---------- CLEANUP ----------
cd "$RELEASES"
BOT_CUR=$(readlink -f "$BASE/bot-current" 2>/dev/null || true)
ls -1dt -- */ | tail -n +$((KEEP + 1)) | while read -r old; do
  r=$(readlink -f "$old")
  [ "$r" = "$(readlink -f "$BASE/current")" ] || [ "$r" = "$BOT_CUR" ] || rm -rf -- "$old"
done
