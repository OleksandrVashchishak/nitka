// Конфіг бота. На сервері змінні приходять з /srv/fata/shared/bot.env (EnvironmentFile у fata-bot.service).

export interface Config {
  token: string;
  /** Чат, з яким бот працює: група адмінів (від'ємний id) або особистий чат власника. */
  chatId: number;
  databaseUrl: string;
  /** База Umami (відвідування). Немає — рядки про відвідувачів просто не показуються. */
  umamiDatabaseUrl?: string;
  umamiDomain: string;
  /** Робоча копія репо (для URL origin) і власне легке дзеркало main бота. */
  repoDir: string;
  gitMirror: string;
  stateFile: string;
  deploysLog: string;
  backupsDir: string;
  backupsLog: string;
  nginxLog: string;
  fail2banLog: string;
  siteUrl: string;
  sslHost: string;
  apiHealthUrl: string;
  webHealthUrl: string;
  /** Пороги алертів про трафік. */
  ipPerMin: number;
  errors5xxPerMin: number;
  bansPerHour: number;
  r2MaxGb: number;
  failedLoginsPerIp10m: number;
  failedLoginsPerHour: number;
  /** Через скільки хвилин незадеплоєний коміт у main — це тривога. */
  undeployedMinutes: number;
}

function req(name: string, ...fallbacks: string[]): string {
  for (const key of [name, ...fallbacks]) {
    const v = process.env[key]?.trim();
    if (v) return v;
  }
  throw new Error(`Немає змінної ${name} (див. /srv/fata/shared/bot.env)`);
}

function num(name: string, def: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : def;
}

export function loadConfig(): Config {
  const chat = Number(req('TG_CHAT_ID', 'TG_OWNER_CHAT_ID'));
  if (!Number.isSafeInteger(chat) || chat === 0) throw new Error('TG_CHAT_ID має бути числом');
  return {
    token: req('TG_BOT_TOKEN'),
    chatId: chat,
    databaseUrl: req('BOT_DATABASE_URL'),
    umamiDatabaseUrl: process.env.BOT_UMAMI_DATABASE_URL?.trim() || undefined,
    umamiDomain: process.env.UMAMI_DOMAIN || 'fatastudio.com',
    repoDir: process.env.REPO_DIR || '/srv/fata/repo',
    gitMirror: process.env.BOT_GIT_MIRROR || '/srv/fata/shared/bot-mirror.git',
    stateFile: process.env.BOT_STATE_FILE || '/srv/fata/shared/bot-state.json',
    deploysLog: process.env.DEPLOYS_LOG || '/srv/fata/shared/deploys.log',
    backupsDir: process.env.BACKUPS_DIR || '/srv/fata/backups',
    backupsLog: process.env.BACKUPS_LOG || '/srv/fata/shared/backups.log',
    nginxLog: process.env.NGINX_LOG || '/var/log/nginx/access.log',
    fail2banLog: process.env.FAIL2BAN_LOG || '/var/log/fail2ban.log',
    siteUrl: process.env.SITE_URL || 'https://fatastudio.com',
    sslHost: process.env.SSL_HOST || 'fatastudio.com',
    apiHealthUrl: process.env.API_HEALTH_URL || 'http://127.0.0.1:3001/api/health',
    webHealthUrl: process.env.WEB_HEALTH_URL || 'http://127.0.0.1:3000/',
    ipPerMin: num('ALERT_IP_PER_MIN', 600),
    errors5xxPerMin: num('ALERT_5XX_PER_MIN', 30),
    bansPerHour: num('ALERT_BANS_PER_HOUR', 20),
    r2MaxGb: num('R2_MAX_GB', 9),
    failedLoginsPerIp10m: num('ALERT_FAILED_LOGINS_IP_10M', 10),
    failedLoginsPerHour: num('ALERT_FAILED_LOGINS_HOUR', 40),
    undeployedMinutes: num('ALERT_UNDEPLOYED_MIN', 25),
  };
}
