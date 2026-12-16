#!/usr/bin/env bash
# Fast full Maestro run (TESTING.md, "Fast run"): one Maestro process per batch,
# system animations off, one login per batch (REUSE_SESSION), seed before each batch.
#
#   TEST_PASSWORD=... COUPLE_EMAIL=... UPCOMING_EMAIL=... UNDECIDED_EMAIL=... \
#     bash apps/mobile/e2e/_tools/run-batches.sh [auth|couple|upcoming|undecided ...]
#
# Credentials come from the environment (scripts/LOCAL.md, test accounts), never from the repo.
# Run from the repo root with api (+ web for the website flows) up and the app installed
# (best: the release build, TESTING.md). Results: apps/mobile/.screenshots/run-<time>/.
set -u
: "${TEST_PASSWORD:?set TEST_PASSWORD}" "${COUPLE_EMAIL:?set COUPLE_EMAIL}" "${UPCOMING_EMAIL:?set UPCOMING_EMAIL}"
: "${UNDECIDED_EMAIL:?set UNDECIDED_EMAIL}"

APP_ID=${APP_ID:-com.anonymous.fatastudio}
E2E=apps/mobile/e2e
OUT=apps/mobile/.screenshots/run-$(date +%Y%m%d-%H%M%S)
STAMP=$(date +%s)
export MAESTRO_CLI_NO_ANALYTICS=1
mkdir -p "$OUT"

# System transitions and dialogs become instant (Reanimated is not affected).
for k in window_animation_scale transition_animation_scale animator_duration_scale; do
  adb shell settings put global "$k" 0
done

AUTH="smoke.yaml auth/email-links.yaml auth/forgot-password.yaml auth/login.yaml auth/register.yaml"
COUPLE="cabinet/navigation.yaml overview/overview-post.yaml notifications/notifications.yaml
  guests/guests-list.yaml guests/guests-crud.yaml inspiration/inspiration.yaml settings/settings.yaml
  contact/contact.yaml settings/delete-account.yaml"
UPCOMING="overview/overview-pre.yaml overview/overview-tasks.yaml checklist/checklist-crud.yaml
  budget/budget-crud.yaml vendors/vendors-crud.yaml day-plan/day-plan.yaml seating/seating-wizard.yaml
  seating/seating-plan.yaml website/website-dashboard.yaml website/website-editor.yaml
  smart-planning/smart-planning.yaml"
# wedding date not chosen yet (seed account with date_undecided)
UNDECIDED="settings/wedding-date.yaml"

batch() { # name email reuse flows...
  local name=$1 email=$2 reuse=$3; shift 3
  local files=() f
  for f in "$@"; do files+=("$E2E/$f"); done
  echo "=== $name $(date +%T)"
  npm run local:seed > "$OUT/seed-$name.log" 2>&1 || { echo "seed failed: $OUT/seed-$name.log"; return 1; }
  adb shell pm clear "$APP_ID" > /dev/null # the first flow logs in through the form
  maestro test \
    -e APP_ID="$APP_ID" -e TEST_EMAIL="$email" -e TEST_PASSWORD="$TEST_PASSWORD" -e REUSE_SESSION="$reuse" \
    -e REG_EMAIL="e2e-reg-$name-$STAMP@test.local" -e REG_PASSWORD="E2ePass$STAMP" \
    --format junit --output "$OUT/$name.xml" --test-output-dir "$OUT" \
    "${files[@]}" > "$OUT/$name.log" 2>&1
  local rc=$?
  echo "$([ $rc = 0 ] && echo PASS || echo FAIL) $name -> $OUT/$name.log"
  grep -E '\[(Passed|Failed)\]' "$OUT/$name.log" | sed 's/^/  /'
}

[ $# -eq 0 ] && set -- auth couple upcoming undecided
for b in "$@"; do
  case $b in
    auth) batch auth "$COUPLE_EMAIL" false $AUTH ;; # auth flows always start signed out
    couple) batch couple "$COUPLE_EMAIL" true $COUPLE ;;
    upcoming) batch upcoming "$UPCOMING_EMAIL" true $UPCOMING ;;
    undecided) batch undecided "$UNDECIDED_EMAIL" true $UNDECIDED ;;
    *) echo "unknown batch: $b"; exit 2 ;;
  esac
done
npm run local:seed > "$OUT/seed-end.log" 2>&1
echo "Results: $OUT"
