// Тексти для кнопок меню. Кожна функція збирає дані й повертає HTML для Telegram.
import os from 'node:os';
import type { Pool } from 'pg';
import type { Config } from './config';
import * as db from './db';
import {
  accessTime,
  fail2banTime,
  isBanLine,
  parseAccessLine,
  summarize,
  tailRotated,
  type AccessEntry,
} from './logs';
import { formatFunnel, formatPeriod, formatSources } from './stats';
import {
  DEPLOY_ICONS,
  diskInfo,
  fail2banBanned,
  latestBackups,
  lastLines,
  memInfo,
  memUsedPct,
  parseBackupLog,
  parseDeployLine,
  serviceStates,
  sslDaysLeft,
} from './system';
import { esc } from './telegram';
import { fmtKyiv, kyivDate, kyivMidnight } from './time';

const DAY = 86_400_000;

export async function periodReport(pool: Pool, kind: 'today' | 'week' | 'month', now = new Date()): Promise<string> {
  if (kind === 'today') {
    const from = kyivMidnight(now);
    const cur = await db.periodCounts(pool, from, now, kyivDate(from), kyivDate(new Date(now.getTime() + DAY)));
    return formatPeriod(`📊 Сьогодні, ${fmtKyiv(now)}`, cur);
  }
  const days = kind === 'week' ? 7 : 30;
  const from = kyivMidnight(now, days - 1);
  const prevFrom = kyivMidnight(now, 2 * days - 1);
  // Попередній період — той самий проміжок, зсунутий назад (з урахуванням поточної години).
  const prevTo = new Date(from.getTime() + (now.getTime() - from.getTime()) - days * DAY);
  const tomorrow = kyivDate(new Date(now.getTime() + DAY));
  const [cur, prev, tot] = await Promise.all([
    db.periodCounts(pool, from, now, kyivDate(from), tomorrow),
    db.periodCounts(pool, prevFrom, prevTo, kyivDate(prevFrom), kyivDate(from)),
    db.totals(pool),
  ]);
  const title = kind === 'week' ? '📅 Тиждень (7 днів)' : '🗓 Місяць (30 днів)';
  return formatPeriod(title, cur, prev, tot);
}

export async function funnelReport(pool: Pool, now = new Date()): Promise<string> {
  return formatFunnel(await db.funnel(pool, kyivMidnight(now, 29)), 30);
}

export async function sourcesReport(pool: Pool, now = new Date()): Promise<string> {
  return formatSources(await db.sources(pool, kyivMidnight(now, 29)), 30);
}

// ---------- Трафік ----------

export async function readAccess(cfg: Config, since: number): Promise<{ entries: AccessEntry[]; truncated: boolean }> {
  const { lines, truncated } = await tailRotated(cfg.nginxLog, since, accessTime);
  const entries: AccessEntry[] = [];
  for (const l of lines) {
    const e = parseAccessLine(l);
    if (e) entries.push(e);
  }
  return { entries, truncated };
}

export async function bansSince(cfg: Config, since: number): Promise<number | null> {
  const { lines } = await tailRotated(cfg.fail2banLog, since, fail2banTime);
  if (lines.length === 0) {
    // Немає доступу до логу чи просто тихо — перевіримо, чи файл читається.
    const probe = await lastLines(cfg.fail2banLog, 1);
    if (probe.length === 0) return null;
  }
  return lines.filter(isBanLine).length;
}

function trafficBlock(title: string, entries: AccessEntry[], truncated: boolean): string[] {
  const s = summarize(entries);
  const p = (n: number) => (s.total ? ` (${Math.round((n / s.total) * 100)}%)` : '');
  const lines = [
    `<b>${title}</b>${truncated ? ' <i>(лог дуже великий — частково)</i>' : ''}`,
    `Запитів: <b>${s.total}</b>, унікальних IP: <b>${s.uniqueIps}</b>`,
    `4xx: ${s.s4xx}${p(s.s4xx)} · 5xx: ${s.s5xx}${p(s.s5xx)} · 429 (відрізано лімітом): <b>${s.s429}</b>`,
  ];
  if (s.topIps.length) lines.push(`Топ IP: ${s.topIps.map(([ip, n]) => `<code>${esc(ip)}</code> ${n}`).join(', ')}`);
  if (s.top404.length) lines.push(`Топ 404: ${s.top404.map(([pth, n]) => `<code>${esc(pth.slice(0, 60))}</code> ${n}`).join(', ')}`);
  return lines;
}

export async function trafficReport(cfg: Config, now = Date.now()): Promise<string> {
  const day = await readAccess(cfg, now - DAY);
  const hourEntries = day.entries.filter((e) => e.time >= now - 3_600_000);
  const [bans, bansDay] = await Promise.all([fail2banBanned(), bansSince(cfg, now - DAY)]);
  return [
    '<b>🛡 Трафік і атаки</b>',
    '',
    ...trafficBlock('За 1 год', hourEntries, false),
    '',
    ...trafficBlock('За 24 год', day.entries, day.truncated),
    '',
    `<b>fail2ban (ssh)</b>: забанено зараз ${bans.current ?? '?'}, за добу ${bansDay ?? '?'}, всього з запуску ${bans.total ?? '?'}`,
  ].join('\n');
}

// ---------- Сервер ----------

const ICON: Record<string, string> = { active: '🟢', activating: '🟡', reloading: '🟡', inactive: '⚪️', failed: '🔴' };

function fmtSize(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

function fmtUptime(sec: number): string {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return d ? `${d} д ${h} год` : `${h} год ${m} хв`;
}

export async function serverReport(cfg: Config): Promise<string> {
  const [states, mem, disk, ssl, backups, blog] = await Promise.all([
    serviceStates(),
    memInfo(),
    diskInfo('/'),
    sslDaysLeft(cfg.sslHost),
    latestBackups(cfg.backupsDir),
    lastLines(cfg.backupsLog, 20),
  ]);
  const [l1, l5, l15] = os.loadavg();
  const lines = [
    '<b>🖥 Сервер</b>',
    '',
    `CPU load: ${l1.toFixed(2)} / ${l5.toFixed(2)} / ${l15.toFixed(2)} (ядер: ${os.cpus().length})`,
    `RAM: ${mem.totalMb - mem.availMb} / ${mem.totalMb} MB · swap: ${mem.swapTotalMb - mem.swapFreeMb} / ${mem.swapTotalMb} MB · разом ${memUsedPct(mem)}%`,
    `Диск: ${disk.usedPct}% зайнято, вільно ${disk.freeGb.toFixed(1)} з ${disk.totalGb.toFixed(0)} GB`,
    `Аптайм: ${fmtUptime(os.uptime())}`,
    '',
    Object.entries(states)
      .map(([n, s]) => `${ICON[s] ?? '⚪️'} ${n}${s === 'active' ? '' : ` — ${s}`}`)
      .join('\n'),
    '',
    `SSL: ${ssl === null ? 'не вдалося перевірити' : `ще ${ssl} дн.`}${ssl !== null && ssl < 14 ? ' ⚠️' : ''}`,
  ];
  const b = backups.db;
  if (b) {
    const ageH = Math.round((Date.now() - b.mtime.getTime()) / 3_600_000);
    lines.push(
      `Бекап: ${fmtKyiv(b.mtime)} (${ageH} год тому), база ${fmtSize(b.size)}` +
        (backups.uploads ? `, фото ${fmtSize(backups.uploads.size)}` : '') +
        (ageH > 30 ? ' ⚠️ давно' : ''),
    );
  } else {
    lines.push('Бекап: локальних файлів немає ⚠️');
  }
  const entries = blog.map(parseBackupLog).filter((e): e is NonNullable<typeof e> => !!e);
  const last = entries[entries.length - 1];
  const lastR2 = [...entries].reverse().find((e) => e.r2Mb !== null);
  if (last && !last.ok) lines.push(`Останній запуск бекапу ❌ ${fmtKyiv(last.time)}: ${esc(last.note)}`);
  if (lastR2) {
    const pctR2 = Math.round(((lastR2.r2Mb ?? 0) / (cfg.r2MaxGb * 1024)) * 100);
    lines.push(`R2: ${lastR2.r2Mb} MB з ${cfg.r2MaxGb} GB (${pctR2}%), станом на ${fmtKyiv(lastR2.time)}`);
  } else {
    lines.push('R2: даних ще немає (з’являться після наступного бекапу)');
  }
  return lines.join('\n');
}

// ---------- Деплої ----------

export async function deploysReport(cfg: Config): Promise<string> {
  const entries = (await lastLines(cfg.deploysLog, 5))
    .map(parseDeployLine)
    .filter((e): e is NonNullable<typeof e> => !!e)
    .reverse();
  if (entries.length === 0) return '<b>🚀 Деплої</b>\n\nЖурнал порожній — з’явиться після наступного деплою.';
  return [
    '<b>🚀 Останні деплої</b>',
    '',
    ...entries.map(
      (e) => `${DEPLOY_ICONS[e.result] ?? esc(e.result)} <code>${esc(e.sha)}</code> ${fmtKyiv(e.time)}\n   ${esc(e.message.slice(0, 120))}`,
    ),
  ].join('\n');
}
