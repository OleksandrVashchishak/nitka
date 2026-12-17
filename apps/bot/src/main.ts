// fata.studio admin bot: меню статистики, миттєві сповіщення, звіти. Працює лише з одним чатом (група адмінів).
import type { Pool } from 'pg';
import { loadConfig, type Config } from './config';
import { createPool, newContacts, newSites, newUsers } from './db';
import { fetchMain, wasAttempted } from './deploycheck';
import { extractErrors, groupErrors, journalSince } from './errors';
import { busiestIp, failedLogins } from './logs';
import * as R from './reports';
import { alertAllowed, loadState, saveState, type BotState } from './state';
import { truncate } from './stats';
import {
  deployRunning,
  diskInfo,
  httpOk,
  lastLines,
  latestBackups,
  memInfo,
  memUsedPct,
  parseBackupLog,
  parseDeployLine,
  restartCount,
  serviceStates,
  sslDaysLeft,
} from './system';
import { esc, Telegram, TelegramError, type InlineKeyboard, type TgMessage, type TgUpdate } from './telegram';
import { kyivDate, kyivParts } from './time';
import { Umami } from './umami';

const MIN = 60_000;
const ALERT_COOLDOWN = 30 * MIN;
/** Попередження «заздалегідь» (SSL, бекап, R2) — не частіше двох разів на добу. */
const WARN_COOLDOWN = 12 * 60 * MIN;
const FIND_PROMPT = '🔎 Кого шукаємо?';

const MENU: InlineKeyboard = [
  [
    { text: '📊 Сьогодні', callback_data: 'today' },
    { text: '📅 Тиждень', callback_data: 'week' },
    { text: '🗓 Місяць', callback_data: 'month' },
  ],
  [
    { text: '🔻 Воронка', callback_data: 'funnel' },
    { text: '📣 Звідки приходять', callback_data: 'sources' },
  ],
  [
    { text: '🧭 Продукт', callback_data: 'product' },
    { text: '🔎 Знайти юзера', callback_data: 'find' },
  ],
  [
    { text: '🛡 Трафік і атаки', callback_data: 'traffic' },
    { text: '🖥 Сервер', callback_data: 'server' },
  ],
  [{ text: '🚀 Деплої', callback_data: 'deploys' }],
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const log = (...a: unknown[]) => console.log(...a);
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

class Bot {
  private username = '';
  private botId = 0;
  private stopping = false;
  private saveChain: Promise<void> = Promise.resolve();
  /** Скільки перевірок поспіль сервіс лежить, і чи вже повідомили. */
  private down: Record<string, { fails: number; alerted: boolean }> = {};
  private restarts: Record<string, Array<{ t: number; n: number }>> = {};

  constructor(
    private readonly cfg: Config,
    private readonly tg: Telegram,
    private readonly pool: Pool,
    private readonly umami: Umami,
    private readonly state: BotState,
  ) {}

  save(): Promise<void> {
    this.saveChain = this.saveChain
      .then(() => saveState(this.cfg.stateFile, this.state))
      .catch((e) => log('[state] не вдалося зберегти:', errMsg(e)));
    return this.saveChain;
  }

  notify(html: string): Promise<unknown> {
    return this.tg.send(this.cfg.chatId, html).catch((e) => log('[notify]', errMsg(e)));
  }

  async start() {
    const me = await this.tg.call<{ id: number; username: string }>('getMe');
    this.username = me.username;
    this.botId = me.id;
    await this.tg
      .call('setMyCommands', {
        commands: [
          { command: 'start', description: 'Меню зі статистикою' },
          { command: 'user', description: 'Знайти юзера: /user email або ім’я' },
        ],
        scope: { type: 'chat', chat_id: this.cfg.chatId },
      })
      .catch((e) => log('[bot] setMyCommands:', errMsg(e)));
    // Перший запуск: позначити «вже бачили» все, що є, щоб не засипати старими подіями.
    const nowIso = new Date().toISOString();
    this.state.lastUserAt ??= nowIso;
    this.state.lastContactAt ??= nowIso;
    this.state.lastSiteAt ??= nowIso;
    await this.save();
    log(`[bot] @${this.username} запущено, чат ${this.cfg.chatId}`);

    this.every(MIN, () => this.pollEvents(), 'events', 5_000);
    this.every(MIN, () => this.checkTraffic(), 'traffic', 20_000);
    this.every(30_000, () => this.checkServices(), 'services', 10_000);
    this.every(10 * MIN, () => this.checkResources(), 'resources', 30_000);
    this.every(MIN, () => this.scheduledReports(), 'reports', 15_000);
    this.every(60 * MIN, () => this.errorsDigest(), 'errors', 90_000);
    this.every(5 * MIN, () => this.checkUndeployed(), 'undeployed', 60_000);
    await this.pollUpdates();
  }

  stop() {
    this.stopping = true;
  }

  private every(ms: number, fn: () => Promise<void>, name: string, firstDelay: number) {
    const tick = async () => {
      if (this.stopping) return;
      try {
        await fn();
      } catch (e) {
        log(`[${name}]`, errMsg(e));
      }
      if (!this.stopping) setTimeout(tick, ms);
    };
    setTimeout(tick, firstDelay);
  }

  // ---------- Вхідні апдейти ----------

  private async pollUpdates() {
    while (!this.stopping) {
      let updates: TgUpdate[];
      try {
        updates = await this.tg.getUpdates(this.state.updateOffset);
      } catch (e) {
        if (e instanceof TelegramError && e.code === 409) log('[updates] інший процес теж читає getUpdates (409)');
        else log('[updates]', errMsg(e));
        await sleep(5000);
        continue;
      }
      for (const u of updates) {
        this.state.updateOffset = u.update_id + 1;
        try {
          await this.handle(u);
        } catch (e) {
          log('[handle]', errMsg(e));
        }
      }
      if (updates.length) await this.save();
    }
  }

  private isOurChat(chatId: number | undefined): boolean {
    return chatId === this.cfg.chatId;
  }

  private async handle(u: TgUpdate) {
    const msg = u.message;
    if (msg) {
      if (msg.migrate_to_chat_id && this.isOurChat(msg.chat.id)) {
        log(`[bot] група стала супергрупою: новий id ${msg.migrate_to_chat_id} — онови TG_CHAT_ID у bot.env`);
        return;
      }
      if (!this.isOurChat(msg.chat.id)) return; // чужі чати — мовчки ігноруємо
      // Відповідь на «🔎 Кого шукаємо?»
      if (this.isFindReply(msg)) {
        await this.tg.send(this.cfg.chatId, await this.safeRender(() => R.userReport(this.pool, this.cfg, msg.text ?? '')));
        return;
      }
      const m = /^\/(start|menu|user)(?:@(\w+))?(?:\s+([\s\S]*))?$/.exec((msg.text ?? '').trim());
      if (!m) return;
      if (m[2] && m[2].toLowerCase() !== this.username.toLowerCase()) return;
      if (m[1] === 'user') {
        if (!m[3]?.trim()) await this.askFind();
        else await this.tg.send(this.cfg.chatId, await this.safeRender(() => R.userReport(this.pool, this.cfg, m[3])));
        return;
      }
      await this.tg.send(this.cfg.chatId, '<b>fata.studio admin</b>\nОберіть, що показати:', MENU);
      return;
    }
    const cq = u.callback_query;
    if (cq) {
      if (!this.isOurChat(cq.message?.chat.id)) return; // і не відповідаємо, щоб не видати бота
      await this.tg.answerCallback(cq.id);
      if (cq.data === 'find') {
        await this.askFind();
        return;
      }
      const started = Date.now();
      const text = await this.safeRender(() => this.render(cq.data ?? ''));
      log(`[menu] ${cq.data} ${Date.now() - started} мс`);
      await this.tg.send(this.cfg.chatId, text, MENU);
    }
  }

  private isFindReply(msg: TgMessage): boolean {
    const r = msg.reply_to_message;
    return !!r && r.from?.id === this.botId && (r.text ?? '').startsWith(FIND_PROMPT) && !!msg.text;
  }

  private askFind() {
    return this.tg.send(
      this.cfg.chatId,
      `${FIND_PROMPT}\nНадішліть email або частину імені <b>у відповідь на це повідомлення</b>. Або: <code>/user email</code>`,
      { force_reply: true, input_field_placeholder: 'email або ім’я' },
    );
  }

  private async safeRender(fn: () => Promise<string>): Promise<string> {
    try {
      return await fn();
    } catch (e) {
      log('[render]', errMsg(e));
      return `⚠️ Не вдалося зібрати дані: ${esc(errMsg(e).slice(0, 200))}`;
    }
  }

  private render(action: string): Promise<string> {
    switch (action) {
      case 'today':
      case 'week':
      case 'month':
        return R.periodReport(this.pool, this.umami, action);
      case 'funnel':
        return R.funnelReport(this.pool);
      case 'sources':
        return R.sourcesReport(this.pool, this.umami);
      case 'product':
        return R.productReport(this.pool, this.umami, this.cfg);
      case 'traffic':
        return R.trafficReport(this.cfg);
      case 'server':
        return R.serverReport(this.cfg);
      case 'deploys':
        return R.deploysReport(this.cfg);
      default:
        return Promise.resolve('Невідома кнопка.');
    }
  }

  // ---------- Події з бази ----------

  private async pollEvents() {
    const s = this.state;
    for (const u of await newUsers(this.pool, new Date(s.lastUserAt!))) {
      await this.notify(
        `🎉 <b>Нова реєстрація</b> №${u.number}\n${esc(u.name)} · <code>${esc(u.email)}</code>\n${u.google ? 'через Google' : 'email + пароль'}`,
      );
      s.lastUserAt = u.createdAt.toISOString();
      await this.save();
    }
    for (const c of await newContacts(this.pool, new Date(s.lastContactAt!))) {
      await this.notify(
        `✉️ <b>Нове звернення</b> «Напишіть нам»\n${esc(c.name)} · <code>${esc(c.email)}</code>\n\n${esc(truncate(c.message, 200))}`,
      );
      s.lastContactAt = c.createdAt.toISOString();
      await this.save();
    }
    for (const w of await newSites(this.pool, new Date(s.lastSiteAt!))) {
      await this.notify(`🌐 <b>Опубліковано сайт-запрошення</b>\n${this.cfg.siteUrl}/w/${esc(w.slug)}`);
      s.lastSiteAt = w.publishedAt.toISOString();
      await this.save();
    }
  }

  // ---------- Трафік ----------

  private async checkTraffic() {
    const now = Date.now();
    const { entries } = await R.readAccess(this.cfg, now - MIN);
    const busiest = busiestIp(entries);
    if (busiest && busiest[1] > this.cfg.ipPerMin && alertAllowed(this.state, 'traffic_ip', now, ALERT_COOLDOWN)) {
      const limited = entries.filter((e) => e.ip === busiest[0] && e.status === 429).length;
      await this.notify(
        `🛡 <b>Підозрілий трафік</b>\n<code>${esc(busiest[0])}</code>: ${busiest[1]} запитів за хвилину` +
          ` (поріг ${this.cfg.ipPerMin}), з них відрізано лімітом (429): ${limited}`,
      );
      await this.save();
    }
    const s5 = entries.filter((e) => e.status >= 500).length;
    if (s5 > this.cfg.errors5xxPerMin && alertAllowed(this.state, 'traffic_5xx', now, ALERT_COOLDOWN)) {
      await this.notify(`🔥 <b>Сплеск помилок 5xx</b>: ${s5} за хвилину (поріг ${this.cfg.errors5xxPerMin})`);
      await this.save();
    }
    // Перебір паролів до кабінету: з одного IP за 10 хв і загалом за годину
    const hour = await R.readAccess(this.cfg, now - 60 * MIN);
    const failed = failedLogins(hour.entries);
    const perIp = new Map<string, number>();
    for (const e of failed) if (e.time >= now - 10 * MIN) perIp.set(e.ip, (perIp.get(e.ip) ?? 0) + 1);
    const worst = [...perIp.entries()].sort((a, b) => b[1] - a[1])[0];
    if (worst && worst[1] >= this.cfg.failedLoginsPerIp10m && alertAllowed(this.state, 'login_ip', now, ALERT_COOLDOWN)) {
      await this.notify(
        `🔐 <b>Перебір паролів</b>: <code>${esc(worst[0])}</code> — ${worst[1]} невдалих входів за 10 хв` +
          ` (з них відрізано лімітом: ${failed.filter((e) => e.ip === worst[0] && e.status === 429).length})`,
      );
      await this.save();
    } else if (failed.length >= this.cfg.failedLoginsPerHour && alertAllowed(this.state, 'login_total', now, ALERT_COOLDOWN)) {
      await this.notify(
        `🔐 <b>Багато невдалих входів</b>: ${failed.length} за годину з ${new Set(failed.map((e) => e.ip)).size} IP`,
      );
      await this.save();
    }
    const bans = await R.bansSince(this.cfg, now - 60 * MIN);
    if (bans !== null && bans > this.cfg.bansPerHour && alertAllowed(this.state, 'bans', now, ALERT_COOLDOWN)) {
      await this.notify(`🛡 <b>fail2ban</b>: ${bans} банів за годину (поріг ${this.cfg.bansPerHour}) — хтось перебирає SSH`);
      await this.save();
    }
  }

  // ---------- Сервіси ----------

  private async checkServices() {
    if (await deployRunning()) return; // під час деплою сервіси перезапускаються штатно
    const states = await serviceStates(['fata-api', 'fata-web', 'postgresql', 'nginx']);
    const health: Record<string, () => Promise<boolean>> = {
      'fata-api': () => httpOk(this.cfg.apiHealthUrl),
      'fata-web': () => httpOk(this.cfg.webHealthUrl, 10_000),
    };
    const now = Date.now();
    for (const [name, st] of Object.entries(states)) {
      const ok = st === 'active' && (health[name] ? await health[name]() : true);
      const d = (this.down[name] ??= { fails: 0, alerted: false });
      if (ok) {
        if (d.alerted) await this.notify(`✅ <b>${name}</b> знову працює`);
        d.fails = 0;
        d.alerted = false;
      } else {
        d.fails++;
        if (d.fails >= 2 && !d.alerted) {
          d.alerted = true;
          await this.notify(`🔥 <b>${name} не працює</b> (стан: ${esc(st)}${st === 'active' ? ', health-check не відповідає' : ''})`);
        }
      }
    }
    // Часті рестарти: > 3 за 10 хв
    for (const name of ['fata-api', 'fata-web']) {
      const n = await restartCount(name);
      const hist = (this.restarts[name] ??= []);
      hist.push({ t: now, n });
      while (hist.length && hist[0].t < now - 10 * MIN) hist.shift();
      const delta = n - Math.min(...hist.map((h) => h.n));
      if (delta > 3 && alertAllowed(this.state, `restarts_${name}`, now, ALERT_COOLDOWN)) {
        await this.notify(`🔥 <b>${name} падає</b>: ${delta} перезапусків за 10 хв. Дивись <code>journalctl -u ${name}</code>`);
        await this.save();
      }
    }
  }

  // ---------- Диск і пам'ять ----------

  private async checkResources() {
    const now = Date.now();
    const disk = await diskInfo('/');
    if (disk.usedPct > 80 && alertAllowed(this.state, 'disk', now, ALERT_COOLDOWN)) {
      await this.notify(`📉 <b>Диск заповнено на ${disk.usedPct}%</b>, вільно ${disk.freeGb.toFixed(1)} GB`);
      await this.save();
    }
    const mem = await memInfo();
    const pct = memUsedPct(mem);
    if (pct > 90 && alertAllowed(this.state, 'memory', now, ALERT_COOLDOWN)) {
      await this.notify(`📉 <b>Пам'ять (RAM+swap) зайнята на ${pct}%</b>`);
      await this.save();
    }
    await this.earlyWarnings(now);
  }

  /** Те, що ще не зламалось, але скоро зламається: сертифікат, бекап, місце в R2. */
  private async earlyWarnings(now: number) {
    const ssl = await sslDaysLeft(this.cfg.sslHost);
    if (ssl !== null && ssl < 14 && alertAllowed(this.state, 'ssl', now, WARN_COOLDOWN)) {
      await this.notify(
        `🔒 <b>SSL-сертифікат закінчується через ${ssl} дн.</b>\ncertbot мав оновити його сам — перевір <code>systemctl status certbot.timer</code>`,
      );
      await this.save();
    }
    const { db: last } = await latestBackups(this.cfg.backupsDir);
    const ageH = last ? (now - last.mtime.getTime()) / 3_600_000 : Infinity;
    if (ageH > 30 && alertAllowed(this.state, 'backup_stale', now, WARN_COOLDOWN)) {
      await this.notify(
        last
          ? `💾 <b>Бекапу не було ${Math.round(ageH)} год</b> (останній ${esc(last.name)}). Перевір <code>systemctl status fata-backup.timer</code>`
          : '💾 <b>Локальних бекапів немає</b>. Перевір <code>systemctl status fata-backup.timer</code>',
      );
      await this.save();
    }
    const entries = (await lastLines(this.cfg.backupsLog, 20)).map(parseBackupLog).filter((e) => e && e.r2Mb !== null);
    const r2 = entries[entries.length - 1];
    if (r2 && r2.r2Mb !== null) {
      const pctR2 = Math.round((r2.r2Mb / (this.cfg.r2MaxGb * 1024)) * 100);
      if (pctR2 > 80 && alertAllowed(this.state, 'r2_full', now, WARN_COOLDOWN)) {
        await this.notify(
          `☁️ <b>R2 заповнено на ${pctR2}%</b> (${r2.r2Mb} MB з ${this.cfg.r2MaxGb} GB). Скоро нові бекапи перестануть вивантажуватись`,
        );
        await this.save();
      }
    }
  }

  // ---------- Помилки з журналів (раз на годину) ----------

  private async errorsDigest() {
    const now = Date.now();
    const since = Math.max(this.state.lastErrorsAt ?? now - 60 * MIN, now - 6 * 60 * MIN);
    const [apiLines, webLines] = await Promise.all([journalSince('fata-api', since), journalSince('fata-web', since)]);
    this.state.lastErrorsAt = now;
    await this.save();
    const api = groupErrors(extractErrors(apiLines, 'api'));
    const web = groupErrors(extractErrors(webLines, 'web'));
    if (api.total + web.total === 0) return;
    const block = (title: string, g: ReturnType<typeof groupErrors>) =>
      g.total === 0
        ? []
        : [`<b>${title}: ${g.total}</b>`, ...g.top.map((e) => `• ${e.count}× <code>${esc(e.text)}</code>`)];
    await this.notify(
      [
        `🐞 <b>Помилки за ${Math.max(1, Math.round((now - since) / 60_000))} хв</b>`,
        ...block('API', api),
        ...block('Веб', web),
        '<i>Деталі: journalctl -u fata-api / -u fata-web</i>',
      ].join('\n'),
    );
  }

  // ---------- Коміт у main, який не доїхав на прод ----------

  private async checkUndeployed() {
    const deployed = (await lastLines(this.cfg.deploysLog, 50))
      .map(parseDeployLine)
      .filter((e): e is NonNullable<typeof e> => !!e);
    const lastSha = deployed[deployed.length - 1]?.sha;
    const head = await fetchMain(this.cfg.repoDir, this.cfg.gitMirror, lastSha);
    if (!head) return;
    const s = this.state;
    if (wasAttempted(head.sha, deployed.map((d) => d.sha)) || !head.deployable) {
      if (s.pendingMain) {
        if (s.pendingMain.alerted && wasAttempted(head.sha, deployed.map((d) => d.sha)))
          await this.notify(`✅ Деплой наздогнав main: <code>${head.sha.slice(0, 7)}</code>`);
        s.pendingMain = undefined;
        await this.save();
      }
      return;
    }
    if (s.pendingMain?.sha !== head.sha) {
      // Новий коміт: якщо попередній уже тривожили — тривога лишається актуальною
      s.pendingMain = { sha: head.sha, seenAt: s.pendingMain?.seenAt ?? Date.now(), alerted: s.pendingMain?.alerted ?? false };
      await this.save();
    }
    const p = s.pendingMain!;
    const waited = Math.round((Date.now() - p.seenAt) / MIN);
    if (!p.alerted && waited >= this.cfg.undeployedMinutes && !(await deployRunning())) {
      p.alerted = true;
      await this.save();
      await this.notify(
        `⚠️ <b>Коміт не доїхав на прод</b> уже ${waited} хв\n<code>${head.sha.slice(0, 7)}</code> ${esc(head.subject.slice(0, 120))}\n` +
          'Схоже, GitHub Actions не задеплоїв: GitHub → Actions → Deploy to VPS (подивитись помилку або Run workflow).',
      );
    }
  }

  // ---------- Звіти за розкладом ----------

  private async scheduledReports() {
    const now = new Date();
    const p = kyivParts(now);
    const today = kyivDate(now);
    // Вікно 2 год: якщо бот перезапускався саме о 21:00 — звіт однаково прийде.
    if (p.h >= 21 && p.h < 23 && this.state.lastEvening !== today) {
      this.state.lastEvening = today;
      await this.save();
      await this.notify(`🌙 <b>Вечірній звіт</b>\n\n${await R.periodReport(this.pool, this.umami, 'today', now)}`);
    }
    if (p.weekday === 1 && p.h >= 10 && p.h < 12 && this.state.lastWeekly !== today) {
      this.state.lastWeekly = today;
      await this.save();
      const [week, funnel] = await Promise.all([
        R.periodReport(this.pool, this.umami, 'week', now),
        R.funnelReport(this.pool, now),
      ]);
      await this.notify(`📈 <b>Тижневий звіт</b>\n\n${week}\n\n${funnel}`);
    }
  }
}

/** Немає/битий bot.env: виходимо з 78 (EX_CONFIG) — юніт має RestartPreventExitStatus=78, тож без рестартів по колу. */
const EXIT_CONFIG = 78;

async function main() {
  let cfg: Config;
  try {
    cfg = loadConfig();
  } catch (e) {
    console.error('[bot] конфіг:', errMsg(e));
    process.exit(EXIT_CONFIG);
  }
  const tg = new Telegram(cfg.token);
  const pool = createPool(cfg.databaseUrl);
  const state = await loadState(cfg.stateFile);
  const umami = Umami.create(cfg.umamiDatabaseUrl, cfg.umamiDomain);
  const bot = new Bot(cfg, tg, pool, umami, state);
  const shutdown = async () => {
    bot.stop();
    await bot.save();
    await pool.end().catch(() => undefined);
    await umami.end();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  await bot.start();
}

main().catch((e) => {
  console.error('[bot] fatal:', errMsg(e));
  process.exit(1);
});
