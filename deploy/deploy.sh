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

exec 9>"$BASE/.deploy.lock"
flock -n 9 || { echo "Інший деплой уже йде"; exit 1; }

log "git fetch ($BRANCH)"
git -C "$REPO" fetch -q origin "$BRANCH"
SHA=$(git -C "$REPO" rev-parse --short "origin/$BRANCH")
DEST="$RELEASES/$(date +%Y%m%d-%H%M%S)-$SHA"
mkdir -p "$DEST"
git -C "$REPO" archive "origin/$BRANCH" | tar -x -C "$DEST"
log "реліз $DEST"

# ---------- API ----------
log "API: npm ci"
cd "$DEST/apps/api"
npm ci --include=dev --no-audit --no-fund --loglevel=error
log "API: prisma generate + nest build"
# Справжні CLI напряму: у node_modules/.bin стоять шими під Render (nest build там — no-op).
# Запобіжник: якщо шим таки перезаписав справжній CLI — стоп, інакше prisma викликає сама себе.
if grep -q -- "-shim.cjs" node_modules/prisma/build/index.js node_modules/@nestjs/cli/bin/nest.js; then
  echo "❌ CLI prisma/nest перезаписаний шимом — дивись scripts/install-prisma-shim.cjs"; exit 1
fi
node node_modules/prisma/build/index.js generate >/dev/null
rm -rf dist ./*.tsbuildinfo
node node_modules/@nestjs/cli/bin/nest.js build
node scripts/verify-dist.cjs
rm -rf uploads && ln -s "$SHARED/uploads" uploads

# ---------- WEB ----------
log "WEB: npm ci"
cd "$DEST/apps/web"
npm ci --include=dev --no-audit --no-fund --loglevel=error
log "WEB: next build"
set -a; . "$SHARED/web.env"; set +a
npm run build

# ---------- SWITCH ----------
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
    healthy && log "попередня версія працює" || log "⚠️ і попередня не відповідає — дивись journalctl -u fata-api -u fata-web"
  fi
  exit 1
fi

# ---------- CLEANUP ----------
cd "$RELEASES"
ls -1dt -- */ | tail -n +$((KEEP + 1)) | while read -r old; do
  [ "$(readlink -f "$old")" = "$(readlink -f "$BASE/current")" ] || rm -rf -- "$old"
done
