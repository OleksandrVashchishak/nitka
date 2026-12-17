#!/usr/bin/env bash
# Примусова команда для ключа GitHub Actions (authorized_keys користувача fata):
#   command="/srv/fata/repo/deploy/remote-deploy.sh",restrict ssh-ed25519 AAAA... github-actions-deploy
# Що б клієнт не попросив виконати — виконується лише це: оновити repo/ і задеплоїти main.
set -euo pipefail
git -C /srv/fata/repo fetch -q origin main
git -C /srv/fata/repo reset -q --hard origin/main   # repo/ — лише дзеркало, локальних змін там немає
exec bash /srv/fata/repo/deploy/deploy.sh
