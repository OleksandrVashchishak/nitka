// fata.studio admin bot: меню статистики, миттєві сповіщення, звіти. Працює лише з одним чатом (група адмінів).
import type { Pool } from 'pg';
import { loadConfig, type Config } from './config';
import { createPool, newContacts, newSites, newUsers } from './db';
import { busiestIp } from './logs';
import * as R from './reports';
import { alertAllowed, loadState, saveState, type BotState } from './state';
import { truncate } from './stats';
import { deployRunning, diskInfo, httpOk, memInfo, memUsedPct, restartCount, serviceStates } from './system';
import { esc, Telegram, TelegramError, type InlineKeyboard, type TgUpdate } from './telegram';
import { kyivDate, kyivParts } from './time';

const MIN = 60_000;
const ALERT_COOLDOWN = 30 * MIN;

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
  private stopping = false;
  private saveChain: Promise<void> = Promise.resolve();
  /** Скільки перевірок поспіль сервіс лежить, і чи вже повідомили. */
  private down: Record<string, { fails: number; alerted: boolean }> = {};
  private restarts: Record<string, Array<{ t: number; n: number }>> = {};

  constructor(
    private readonly cfg: Config,
    private readonly tg: Telegram,
    private readonly pool: Pool,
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
    const me = await this.tg.call<{ username: string }>('getMe');
    this.username = me.username;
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
      const m = /^\/(start|menu)(?:@(\w+))?(?:\s|$)/.exec(msg.text ?? '');
      if (!m) return;
      if (m[2] && m[2].toLowerCase() !== this.username.toLowerCase()) return;
      await this.tg.send(this.cfg.chatId, '<b>fata.studio admin</b>\nОберіть, що показати:', MENU);
      return;
    }
    const cq = u.callback_query;
    if (cq) {
      if (!this.isOurChat(cq.message?.chat.id)) return; // і не відповідаємо, щоб не видати бота
      await this.tg.answerCallback(cq.id);
      const started = Date.now();
      let text: string;
      try {
        text = await this.render(cq.data ?? '');
      } catch (e) {
        log('[render]', cq.data, errMsg(e));
        text = `⚠️ Не вдалося зібрати дані: ${esc(errMsg(e).slice(0, 200))}`;
      }
      log(`[menu] ${cq.data} ${Date.now() - started} мс`);
      await this.tg.send(this.cfg.chatId, text, MENU);
    }
  }

  private render(action: string): Promise<string> {
    switch (action) {
      case 'today':
      case 'week':
      case 'month':
        return R.periodReport(this.pool, action);
      case 'funnel':
        return R.funnelReport(this.pool);
      case 'sources':
        return R.sourcesReport(this.pool);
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
      await this.notify(`🌙 <b>Вечірній звіт</b>\n\n${await R.periodReport(this.pool, 'today', now)}`);
    }
    if (p.weekday === 1 && p.h >= 10 && p.h < 12 && this.state.lastWeekly !== today) {
      this.state.lastWeekly = today;
      await this.save();
      const [week, funnel] = await Promise.all([R.periodReport(this.pool, 'week', now), R.funnelReport(this.pool, now)]);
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
  const bot = new Bot(cfg, tg, pool, state);
  const shutdown = async () => {
    bot.stop();
    await bot.save();
    await pool.end().catch(() => undefined);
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
