#!/usr/bin/env bash
# Викликає fata-alert@<юніт>.service (OnFailure= у fata-api / fata-web / fata-backup):
# надсилає в Telegram, що юніт упав, і останні рядки його журналу. Без bot.env — нічого не робить.
UNIT=${1:-?}
case "$UNIT" in
  fata-backup*) TITLE="💾 <b>Бекап упав</b>" ;;
  *)            TITLE="🔥 <b>$UNIT упав</b>" ;;
esac
TAIL=$(journalctl -u "$UNIT" -n 8 --no-pager -o cat 2>/dev/null | cut -c1-200 | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g')
bash "$(dirname "$(readlink -f "$0")")/tg-send.sh" "$TITLE
<pre>${TAIL:-журнал недоступний}</pre>
journalctl -u $UNIT"
exit 0
